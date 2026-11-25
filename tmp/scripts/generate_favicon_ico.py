import struct
import zlib

def create_simple_png(width, height):
    # Colors:
    # Background: #0f172a (15, 23, 42, 255)
    # Solar panel: #f59e0b (245, 158, 11, 255)
    # Van cyan: #38bdf8 (56, 189, 248, 255)
    # Window: #e0f2fe (224, 242, 254, 255)
    # Wheels: #0f172a / #38bdf8
    
    pixels = []
    for y in range(height):
        row = [0] # filter type 0
        for x in range(width):
            # Squircle mask (corner rounding)
            dx = max(abs(x - width / 2) - (width / 2 - 4), 0)
            dy = max(abs(y - height / 2) - (height / 2 - 4), 0)
            dist = dx * dx + dy * dy
            if dist > 16:
                # Transparent outside squircle
                row.extend([0, 0, 0, 0])
                continue
            
            # Solar panel (y between 4 and 8, x between 7 and 25)
            if 4 <= y <= 7 and 7 <= x <= 25:
                if x in (13, 19):
                    row.extend([120, 53, 15, 255]) # separator
                else:
                    row.extend([245, 158, 11, 255]) # amber solar
            # Solar rack legs
            elif 8 <= y <= 9 and x in (9, 23):
                row.extend([148, 163, 184, 255])
            # Van body
            elif 10 <= y <= 22 and 6 <= x <= 26:
                # Windows
                if 12 <= y <= 16:
                    if 10 <= x <= 15:
                        row.extend([224, 242, 254, 255]) # camper window
                    elif 17 <= x <= 24 and not (y == 12 and x >= 23):
                        row.extend([224, 242, 254, 255]) # windshield
                    else:
                        row.extend([56, 189, 248, 255]) # van cyan
                # Wheel cutouts
                elif 20 <= y <= 22 and (8 <= x <= 13 or 20 <= x <= 25):
                    # Wheels
                    if (x - 10.5)**2 + (y - 21.5)**2 <= 6.25:
                        if (x - 10.5)**2 + (y - 21.5)**2 <= 1.5:
                            row.extend([56, 189, 248, 255])
                        else:
                            row.extend([15, 23, 42, 255])
                    elif (x - 22.5)**2 + (y - 21.5)**2 <= 6.25:
                        if (x - 22.5)**2 + (y - 21.5)**2 <= 1.5:
                            row.extend([56, 189, 248, 255])
                        else:
                            row.extend([15, 23, 42, 255])
                    else:
                        row.extend([15, 23, 42, 255])
                else:
                    row.extend([56, 189, 248, 255])
            # Headlight
            elif 17 <= y <= 18 and x == 26:
                row.extend([254, 240, 138, 255])
            else:
                # Deep navy background
                row.extend([15, 23, 42, 255])
        pixels.append(bytes(row))
    
    raw_data = b"".join(pixels)
    compressed = zlib.compress(raw_data)
    
    def chunk(tag, data):
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xffffffff)
    
    png = b"\x89PNG\r\n\x1a\n"
    png += chunk(b"IHDR", struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0))
    png += chunk(b"IDAT", compressed)
    png += chunk(b"IEND", b"")
    return png

def create_ico(png_data):
    # ICONDIR
    ico = struct.pack("<HHH", 0, 1, 1)
    # ICONDIRENTRY (32x32, 0 colors, reserved 0, planes 1, 32 bpp, size, offset 22)
    ico += struct.pack("<BBBBHHII", 32, 32, 0, 0, 1, 32, len(png_data), 22)
    ico += png_data
    return ico

png = create_simple_png(32, 32)
ico = create_ico(png)

with open("public/favicon.ico", "wb") as f:
    f.write(ico)

print(f"favicon.ico created successfully ({len(ico)} bytes)")
