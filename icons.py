"""Draw the WT LED grid at native home-screen icon sizes."""
import struct
import zlib

GRID = ['10001011111', '10001000100', '10001000100', '10001000100',
        '10101000100', '10101000100', '01010000100']


def chunk(tag, data):
    return struct.pack('>I', len(data)) + tag + data + struct.pack('>I', zlib.crc32(tag + data))


def icons(docs):
    for n in (180, 192, 512):
        pixels = bytearray()
        for y in range(n):
            pixels.append(0)
            for x in range(n):
                col, row = (x + .5) * 13 / n - 1, (y + .5) * 13 / n - 3
                lit = (0 <= col < 11 and 0 <= row < 7 and GRID[int(row)][int(col)] == '1'
                       and (col % 1 - .5)**2 + (row % 1 - .5)**2 < .19)
                pixels.extend((255, 187, 73) if lit else (16, 23, 28))
        header = struct.pack('>IIBBBBB', n, n, 8, 2, 0, 0, 0)
        (docs / f'wt-{n}.png').write_bytes(b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', header)
            + chunk(b'IDAT', zlib.compress(pixels)) + chunk(b'IEND', b''))
