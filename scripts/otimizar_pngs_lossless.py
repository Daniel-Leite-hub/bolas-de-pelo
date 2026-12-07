#!/usr/bin/env python3
"""
Pipeline reprodutível de compressão ESTRITAMENTE LOSSLESS para todos os PNGs de
`public/assets/` do jogo *Bolas de Pelo: Guerra dos Becos* (Frente L7 / Módulo 15).

Garantias matemáticas invioláveis:
1. Nunca redimensiona, nunca converte de PNG, nunca quantiza cores e nunca altera alpha.
2. Preserva estritamente `(width, height)`, `mode` (`RGB`/`RGBA`) e **100% dos bytes crus**
   de todos os pixels (`SHA-256(img.tobytes())` idêntico antes e depois).
3. Só substitui o arquivo em disco quando o resultado for **estritamente menor em bytes**
   e após validação completa em memória (escrita atômica via arquivo temporário).
4. Valida `public/assets/manifest.json` (`180/180` entradas, `0` ausentes, `0` órfãos)
   e comprova `SHA-256` inalterado do `manifest.json`.

Motores suportados (`--engine`):
- `auto` (padrão): usa `pyoxipng` (oxipng Rust: 10 filtros PNG + libdeflater(12) + Zopfli,
  com `color_type_reduction=False`, `bit_depth_reduction=False`, `optimize_alpha=False`,
  `strip=safe`) se instalado; caso contrário faz fallback automático para Pillow (`optimize=True`).
- `oxipng`: exige `pyoxipng`.
- `pillow`: usa apenas Pillow (`optimize=True, compress_level=9`).

Uso:
  python scripts/otimizar_pngs_lossless.py            # otimiza (oxipng + Zopfli) e audita
  python scripts/otimizar_pngs_lossless.py --fast     # otimiza só com libdeflater(12) (~25s)
  python scripts/otimizar_pngs_lossless.py --check    # auditoria somente-leitura (não grava)
"""

from __future__ import annotations

import argparse
import hashlib
import io
import json
import os
import sys
import tempfile
import time
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from PIL import Image

try:
    import oxipng  # type: ignore[import-not-found]
except ImportError:
    oxipng = None


REPO_ROOT = Path(__file__).resolve().parent.parent
ASSETS_DIR = REPO_ROOT / "public" / "assets"
MANIFEST_PATH = ASSETS_DIR / "manifest.json"


@dataclass(frozen=True)
class AssinaturaPixel:
    largura: int
    altura: int
    modo: str
    sha256_pixels: str


@dataclass(frozen=True)
class ResultadoArquivo:
    rel_path: str
    pasta: str
    bytes_antes: int
    bytes_depois: int
    atualizado: bool
    modo: str
    dimensoes: tuple[int, int]
    estrategia_vencedora: str

    @property
    def economia_bytes(self) -> int:
        return self.bytes_antes - self.bytes_depois


def sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def extrair_assinatura_pixel(png_bytes: bytes) -> AssinaturaPixel:
    with Image.open(io.BytesIO(png_bytes)) as img:
        img.load()
        largura, altura = img.size
        modo = img.mode
        pixel_hash = sha256_bytes(img.tobytes())
    return AssinaturaPixel(
        largura=largura,
        altura=altura,
        modo=modo,
        sha256_pixels=pixel_hash,
    )


def extrair_pngs_manifest(manifest_obj: Any) -> set[str]:
    encontrados: set[str] = set()

    def percorrer(no: Any) -> None:
        if isinstance(no, dict):
            for chave in ("file", "foregroundFile"):
                arquivo = no.get(chave)
                if isinstance(arquivo, str) and arquivo.lower().endswith(".png"):
                    normalizado = arquivo.lstrip("/")
                    if normalizado.startswith("assets/"):
                        normalizado = normalizado[len("assets/") :]
                    encontrados.add(normalizado)
            for valor in no.values():
                percorrer(valor)
        elif isinstance(no, list):
            for item in no:
                percorrer(item)

    percorrer(manifest_obj)
    return encontrados


def listar_pngs_disco(assets_dir: Path) -> set[str]:
    encontrados: set[str] = set()
    for caminho in assets_dir.rglob("*.png"):
        rel = caminho.relative_to(assets_dir).as_posix()
        encontrados.add(rel)
    return encontrados


def otimizar_pillow(raw_bytes: bytes) -> bytes:
    with Image.open(io.BytesIO(raw_bytes)) as img:
        img.load()
        buf = io.BytesIO()
        img.save(buf, format="PNG", optimize=True, compress_level=9)
        return buf.getvalue()


def otimizar_oxipng(raw_bytes: bytes, zopfli_iterations: int) -> tuple[bytes, str]:
    assert oxipng is not None
    todos_filtros = [
        oxipng.RowFilter.NoOp,
        oxipng.RowFilter.Sub,
        oxipng.RowFilter.Up,
        oxipng.RowFilter.Average,
        oxipng.RowFilter.Paeth,
        oxipng.RowFilter.MinSum,
        oxipng.RowFilter.Entropy,
        oxipng.RowFilter.Bigrams,
        oxipng.RowFilter.BigEnt,
        oxipng.RowFilter.Brute,
    ]
    opcoes_base = {
        "filter": todos_filtros,
        "interlace": oxipng.Interlacing.Off,
        "optimize_alpha": False,
        "bit_depth_reduction": False,
        "color_type_reduction": False,
        "palette_reduction": False,
        "grayscale_reduction": False,
        "idat_recoding": True,
        "scale_16": False,
        "strip": oxipng.StripChunks.safe(),
    }

    melhor_bytes = raw_bytes
    vencedor = "original"

    candidato_ld = oxipng.optimize_from_memory(
        raw_bytes,
        deflate=oxipng.Deflaters.libdeflater(12),
        fast_evaluation=False,
        **opcoes_base,
    )
    if len(candidato_ld) < len(melhor_bytes):
        melhor_bytes = candidato_ld
        vencedor = "oxipng+libdeflater(12)"

    if zopfli_iterations > 0:
        candidato_z = oxipng.optimize_from_memory(
            raw_bytes,
            deflate=oxipng.Deflaters.zopfli(zopfli_iterations),
            fast_evaluation=True,
            **opcoes_base,
        )
        if len(candidato_z) < len(melhor_bytes):
            melhor_bytes = candidato_z
            vencedor = f"oxipng+zopfli({zopfli_iterations})"

    return melhor_bytes, vencedor


def gravar_atomico(destino: Path, conteudo: bytes) -> None:
    fd, tmp_name = tempfile.mkstemp(dir=destino.parent, prefix=".tmp_lossless_", suffix=".png")
    try:
        with os.fdopen(fd, "wb") as f:
            f.write(conteudo)
        os.replace(tmp_name, destino)
    except Exception:
        if os.path.exists(tmp_name):
            os.remove(tmp_name)
        raise


def formatar_mb(n_bytes: int) -> str:
    return f"{n_bytes / 1_048_576:.2f} MB"


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Compressão estritamente lossless dos PNGs de public/assets/ com prova pixel-a-pixel."
    )
    parser.add_argument(
        "--check",
        action="store_true",
        help="Modo somente-leitura: valida manifest.json, órfãos e legibilidade sem alterar arquivos.",
    )
    parser.add_argument(
        "--fast",
        action="store_true",
        help="Pula Zopfli e usa apenas oxipng + libdeflater(12) (~25s para 180 PNGs).",
    )
    parser.add_argument(
        "--zopfli-iterations",
        type=int,
        default=5,
        help="Número de iterações do Zopfli quando pyoxipng está ativo (padrão: 5; 0 desativa).",
    )
    parser.add_argument(
        "--engine",
        choices=["auto", "oxipng", "pillow"],
        default="auto",
        help="Motor lossless: auto (padrão), oxipng ou pillow.",
    )
    parser.add_argument(
        "--report-json",
        type=Path,
        default=None,
        help="Opcional: grava relatório estruturado JSON no caminho informado.",
    )
    args = parser.parse_args()

    if not MANIFEST_PATH.is_file():
        print(f"ERRO: manifest.json não encontrado em {MANIFEST_PATH}", file=sys.stderr)
        return 1

    manifest_raw_antes = MANIFEST_PATH.read_bytes()
    manifest_sha_antes = sha256_bytes(manifest_raw_antes)
    manifest_obj = json.loads(manifest_raw_antes.decode("utf-8"))

    pngs_manifest = extrair_pngs_manifest(manifest_obj)
    pngs_disco = listar_pngs_disco(ASSETS_DIR)
    ausentes = sorted(pngs_manifest - pngs_disco)
    orfaos = sorted(pngs_disco - pngs_manifest)

    if ausentes or orfaos:
        print(f"ERRO DE INTEGRIDADE: ausentes={len(ausentes)}, órfãos={len(orfaos)}", file=sys.stderr)
        for item in ausentes[:10]:
            print(f"  AUSENTE: {item}", file=sys.stderr)
        for item in orfaos[:10]:
            print(f"  ÓRFÃO:   {item}", file=sys.stderr)
        return 1

    usar_oxipng = False
    if args.engine == "oxipng":
        if oxipng is None:
            print("ERRO: --engine oxipng solicitado, mas `pyoxipng` não está instalado.", file=sys.stderr)
            return 1
        usar_oxipng = True
    elif args.engine == "auto":
        usar_oxipng = oxipng is not None

    zopfli_iters = 0 if args.fast else max(0, args.zopfli_iterations)
    motor_label = (
        f"pyoxipng (10 filtros + libdeflater(12)"
        + (f" + zopfli({zopfli_iters}))" if zopfli_iters > 0 else ")")
        if usar_oxipng
        else "Pillow (optimize=True, compress_level=9)"
    )

    arquivos_ordenados = sorted(pngs_manifest)
    print(f"=== Pipeline Lossless PNG — Bolas de Pelo ({len(arquivos_ordenados)}/{len(pngs_disco)} PNGs) ===", flush=True)
    print(f"Modo:   {'CHECK (somente leitura)' if args.check else 'OTIMIZAÇÃO LOSSLESS'}", flush=True)
    print(f"Motor:  {motor_label}", flush=True)
    print(f"Manifest SHA-256 inicial: {manifest_sha_antes[:16]}...", flush=True)

    t0 = time.time()
    assinaturas_originais: dict[str, AssinaturaPixel] = {}
    resultados: list[ResultadoArquivo] = []

    for idx, rel in enumerate(arquivos_ordenados, start=1):
        caminho = ASSETS_DIR / rel
        pasta = rel.split("/")[0]
        raw_orig = caminho.read_bytes()
        ass_orig = extrair_assinatura_pixel(raw_orig)
        assinaturas_originais[rel] = ass_orig

        if ass_orig.modo not in ("RGB", "RGBA"):
            print(f"AVISO: modo incomum '{ass_orig.modo}' em {rel}", flush=True)

        if args.check:
            resultados.append(
                ResultadoArquivo(
                    rel_path=rel,
                    pasta=pasta,
                    bytes_antes=len(raw_orig),
                    bytes_depois=len(raw_orig),
                    atualizado=False,
                    modo=ass_orig.modo,
                    dimensoes=(ass_orig.largura, ass_orig.altura),
                    estrategia_vencedora="check",
                )
            )
            continue

        if usar_oxipng:
            melhor_bytes, estrategia = otimizar_oxipng(raw_orig, zopfli_iters)
        else:
            cand_pil = otimizar_pillow(raw_orig)
            if len(cand_pil) < len(raw_orig):
                melhor_bytes, estrategia = cand_pil, "pillow(9)"
            else:
                melhor_bytes, estrategia = raw_orig, "original"

        atualizado = False
        if len(melhor_bytes) < len(raw_orig):
            ass_nova = extrair_assinatura_pixel(melhor_bytes)
            if ass_nova != ass_orig:
                print(
                    f"ERRO CRÍTICO: violação pixel-a-pixel bloqueada em {rel}! "
                    f"orig={ass_orig} nova={ass_nova}",
                    file=sys.stderr,
                )
                return 2
            gravar_atomico(caminho, melhor_bytes)
            atualizado = True
            bytes_final = len(melhor_bytes)
        else:
            bytes_final = len(raw_orig)
            estrategia = "original"

        resultados.append(
            ResultadoArquivo(
                rel_path=rel,
                pasta=pasta,
                bytes_antes=len(raw_orig),
                bytes_depois=bytes_final,
                atualizado=atualizado,
                modo=ass_orig.modo,
                dimensoes=(ass_orig.largura, ass_orig.altura),
                estrategia_vencedora=estrategia,
            )
        )

        if idx % 20 == 0 or idx == len(arquivos_ordenados):
            elapsed = time.time() - t0
            parcial_antes = sum(r.bytes_antes for r in resultados)
            parcial_depois = sum(r.bytes_depois for r in resultados)
            econ = (1 - parcial_depois / parcial_antes) * 100 if parcial_antes else 0.0
            print(
                f"  [{idx:3d}/{len(arquivos_ordenados)}] {formatar_mb(parcial_antes)} -> "
                f"{formatar_mb(parcial_depois)} (-{econ:.2f}%) em {elapsed:.1f}s",
                flush=True,
            )

    # Reauditoria independente direto do disco
    verificados_ok = 0
    for rel in arquivos_ordenados:
        raw_disco = (ASSETS_DIR / rel).read_bytes()
        ass_disco = extrair_assinatura_pixel(raw_disco)
        if ass_disco != assinaturas_originais[rel]:
            print(f"ERRO NA REAUDITORIA EM DISCO: divergência em {rel}!", file=sys.stderr)
            return 3
        verificados_ok += 1

    manifest_sha_depois = sha256_bytes(MANIFEST_PATH.read_bytes())
    if manifest_sha_depois != manifest_sha_antes:
        print("ERRO: manifest.json foi modificado inesperadamente!", file=sys.stderr)
        return 4

    pngs_disco_depois = listar_pngs_disco(ASSETS_DIR)
    if pngs_disco_depois != pngs_manifest:
        print("ERRO: divergência de inventário em disco após execução!", file=sys.stderr)
        return 5

    # Sumário por pasta
    por_pasta: dict[str, list[ResultadoArquivo]] = {}
    for r in resultados:
        por_pasta.setdefault(r.pasta, []).append(r)

    total_antes = sum(r.bytes_antes for r in resultados)
    total_depois = sum(r.bytes_depois for r in resultados)
    total_econ = total_antes - total_depois
    total_pct = (total_econ / total_antes * 100) if total_antes else 0.0
    total_atualizados = sum(1 for r in resultados if r.atualizado)
    tempo_total = time.time() - t0

    print("\n=== Relatório por Pasta ===")
    print(f"{'Pasta':12s} | {'Qtd':>3s} | {'Antes':>9s} | {'Depois':>9s} | {'Economia':>10s} | {'%':>6s}")
    print("-" * 64)
    for pasta in sorted(por_pasta):
        itens = por_pasta[pasta]
        a = sum(i.bytes_antes for i in itens)
        d = sum(i.bytes_depois for i in itens)
        e = a - d
        pct = (e / a * 100) if a else 0.0
        print(
            f"{pasta:12s} | {len(itens):3d} | {formatar_mb(a):>9s} | {formatar_mb(d):>9s} | "
            f"{e / 1024:7.1f} KB | {pct:5.2f}%"
        )
    print("-" * 64)
    print(
        f"{'TOTAL':12s} | {len(resultados):3d} | {formatar_mb(total_antes):>9s} | "
        f"{formatar_mb(total_depois):>9s} | {total_econ / 1024:7.1f} KB | {total_pct:5.2f}%"
    )

    if not args.check:
        print(f"\nArquivos reduzidos em disco: {total_atualizados}/{len(resultados)}")
        print("Top 10 maiores economias:")
        for r in sorted(resultados, key=lambda x: x.economia_bytes, reverse=True)[:10]:
            if r.economia_bytes <= 0:
                break
            pct = r.economia_bytes / r.bytes_antes * 100
            print(
                f"  -{r.economia_bytes / 1024:6.1f} KB (-{pct:5.2f}%) | "
                f"{r.bytes_antes / 1024:6.1f} -> {r.bytes_depois / 1024:6.1f} KB | "
                f"{r.estrategia_vencedora:22s} | {r.rel_path}"
            )

    print(
        f"\nPROVA LOSSLESS 100% APROVADA: {verificados_ok}/{len(arquivos_ordenados)} PNGs com "
        f"(largura, altura, modo RGB/RGBA, SHA-256 dos pixels) 100% idênticos | "
        f"manifest.json intacto ({manifest_sha_depois[:16]}...) | 0 ausentes | 0 órfãos | {tempo_total:.1f}s"
    )

    if args.report_json:
        payload = {
            "motor": motor_label,
            "modo_check": args.check,
            "total_arquivos": len(resultados),
            "arquivos_reduzidos": total_atualizados,
            "bytes_antes": total_antes,
            "bytes_depois": total_depois,
            "economia_bytes": total_econ,
            "economia_percentual": round(total_pct, 4),
            "manifest_sha256": manifest_sha_depois,
            "verificados_pixel_a_pixel": verificados_ok,
            "duracao_segundos": round(tempo_total, 2),
            "pastas": {
                pasta: {
                    "quantidade": len(itens),
                    "bytes_antes": sum(i.bytes_antes for i in itens),
                    "bytes_depois": sum(i.bytes_depois for i in itens),
                }
                for pasta, itens in sorted(por_pasta.items())
            },
        }
        args.report_json.parent.mkdir(parents=True, exist_ok=True)
        args.report_json.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
