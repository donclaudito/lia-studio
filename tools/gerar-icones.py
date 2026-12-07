#!/usr/bin/env python3
"""Gera os ícones PNG do Lia Studio (sem dependências externas).

Uso: python3 tools/gerar-icones.py
Saída: icon-192.png, icon-512.png, icon-maskable-512.png, icon-180.png
"""
import math
import struct
import zlib
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent

VIOLETA = (124, 92, 255)
CIANO = (34, 211, 238)


def sd_round_rect(x, y, cx, cy, hw, hh, r):
    dx = abs(x - cx) - (hw - r)
    dy = abs(y - cy) - (hh - r)
    ax, ay = max(dx, 0.0), max(dy, 0.0)
    return math.hypot(ax, ay) + min(max(dx, dy), 0.0) - r


def sd_capsule(x, y, ax, ay, bx, by, r):
    pax, pay = x - ax, y - ay
    bax, bay = bx - ax, by - ay
    h = max(0.0, min(1.0, (pax * bax + pay * bay) / (bax * bax + bay * bay)))
    return math.hypot(pax - bax * h, pay - bay * h) - r


def cobrir(dist):
    """Cobertura suave (anti-aliasing) a partir da distância com sinal."""
    return max(0.0, min(1.0, 0.5 - dist))


def render(tamanho, maskable=False):
    S = float(tamanho)
    pixels = []
    raio = 0.0 if maskable else 0.235 * S
    centro = S / 2
    escala = 0.82 if maskable else 1.0

    for py in range(tamanho):
        for px in range(tamanho):
            x, y = px + 0.5, py + 0.5

            if maskable:
                a_bg = 1.0
            else:
                a_bg = cobrir(sd_round_rect(x, y, centro, centro, centro, centro, raio))

            if a_bg <= 0.0:
                pixels.extend((0, 0, 0, 0))
                continue

            t = max(0.0, min(1.0, 0.62 * (x / S) + 0.38 * (y / S)))
            r = VIOLETA[0] + (CIANO[0] - VIOLETA[0]) * t
            g = VIOLETA[1] + (CIANO[1] - VIOLETA[1]) * t
            b = VIOLETA[2] + (CIANO[2] - VIOLETA[2]) * t

            # brilho suave no canto superior esquerdo
            d = math.hypot(x - 0.24 * S, y - 0.18 * S) / (0.95 * S)
            brilho = max(0.0, 1.0 - d) * 0.16
            r += (255 - r) * brilho
            g += (255 - g) * brilho
            b += (255 - b) * brilho

            # glifo "L" (duas cápsulas), escalado a partir do centro
            def mx(v):
                return centro + (v * S - centro) * escala

            r_cap = 0.050 * S * escala
            a_vert = sd_capsule(x, y, mx(0.38), mx(0.26), mx(0.38), mx(0.70), r_cap)
            a_horiz = sd_capsule(x, y, mx(0.38), mx(0.70), mx(0.64), mx(0.70), r_cap)
            a_glyph = max(cobrir(a_vert), cobrir(a_horiz))

            if a_glyph > 0.0:
                r = r * (1 - a_glyph) + 255 * a_glyph
                g = g * (1 - a_glyph) + 255 * a_glyph
                b = b * (1 - a_glyph) + 255 * a_glyph

            pixels.extend((int(r + 0.5), int(g + 0.5), int(b + 0.5), int(a_bg * 255 + 0.5)))
    return pixels


def salvar_png(caminho, tamanho, pixels):
    linhas = b''.join(
        b'\x00' + bytes(pixels[y * tamanho * 4:(y + 1) * tamanho * 4])
        for y in range(tamanho)
    )

    def bloco(tipo, dados):
        corpo = tipo + dados
        return (struct.pack('>I', len(dados)) + corpo +
                struct.pack('>I', zlib.crc32(corpo) & 0xFFFFFFFF))

    ihdr = struct.pack('>IIBBBBB', tamanho, tamanho, 8, 6, 0, 0, 0)
    png = (b'\x89PNG\r\n\x1a\n' + bloco(b'IHDR', ihdr) +
           bloco(b'IDAT', zlib.compress(linhas, 9)) + bloco(b'IEND', b''))
    caminho.write_bytes(png)
    print(f'  {caminho.name}  {tamanho}x{tamanho}  {len(png) / 1024:.1f} KB')


def main():
    print('Gerando ícones do Lia Studio…')
    for tamanho, maskable, nome in [
        (192, False, 'icon-192.png'),
        (512, False, 'icon-512.png'),
        (512, True, 'icon-maskable-512.png'),
        (180, False, 'icon-180.png'),
    ]:
        salvar_png(RAIZ / nome, tamanho, render(tamanho, maskable))
    print('Pronto.')


if __name__ == '__main__':
    main()
