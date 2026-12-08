#!/usr/bin/env python3
"""Generate PWA icons untuk Zoom Rental Platform (video-camera motif, biru-ungu)."""
from PIL import Image, ImageDraw

def make_icon(size, maskable=False):
    img = Image.new("RGB", (size, size), (39, 77, 231))  # brand-600
    d = ImageDraw.Draw(img)

    # Gradient manual atas-bawah (biru -> ungu)
    top = (39, 77, 231)
    bottom = (109, 40, 217)
    for y in range(size):
        t = y / size
        r = int(top[0] * (1 - t) + bottom[0] * t)
        g = int(top[1] * (1 - t) + bottom[1] * t)
        b = int(top[2] * (1 - t) + bottom[2] * t)
        d.line([(0, y), (size, y)], fill=(r, g, b))

    scale = size / 512
    # Lingkaran putih semi transparan dekoratif
    if not maskable:
        d.ellipse([size*0.62, -size*0.18, size*1.25, size*0.45], fill=(255, 255, 255, 26))
    else:
        # maskable: konten di tengah 80%
        pass

    # Kamera video icon (putih)
    cx, cy = size/2, size/2
    # Body rounded rect
    bw, bh = 190*scale, 130*scale
    x0, y0 = cx - bw/2 - 30*scale, cy - bh/2
    d.rounded_rectangle([x0, y0, x0+bw, y0+bh], radius=28*scale, fill=(255, 255, 255))
    # Lensa (triangle kanan)
    lx = x0 + bw + 6*scale
    d.polygon([(lx, cy - 34*scale), (lx + 70*scale, cy - 62*scale), (lx + 70*scale, cy + 62*scale), (lx, cy + 34*scale)], fill=(255, 255, 255))
    # Titik dalam body
    d.ellipse([x0+30*scale, y0+40*scale, x0+62*scale, y0+72*scale], fill=(124, 58, 237))

    img.save(f"/home/z/my-project/zoom-rental/public/icons/icon-{size}.png")

def make_favicon(size):
    img = Image.new("RGB", (size, size), (39, 77, 231))
    d = ImageDraw.Draw(img)
    scale = size / 512
    cx, cy = size/2, size/2
    bw, bh = 190*scale, 130*scale
    x0, y0 = cx - bw/2 - 30*scale, cy - bh/2
    d.rounded_rectangle([x0, y0, x0+bw, y0+bh], radius=28*scale, fill=(255, 255, 255))
    lx = x0 + bw + 6*scale
    d.polygon([(lx, cy - 34*scale), (lx + 70*scale, cy - 62*scale), (lx + 70*scale, cy + 62*scale), (lx, cy + 34*scale)], fill=(255, 255, 255))
    img.save(f"/home/z/my-project/zoom-rental/public/icons/icon-{size}.png")

make_icon(192)
make_icon(512)
make_icon(512, maskable=True)
make_favicon(64)
make_favicon(32)

# Simpan versi maskable terpisah
img = Image.open("/home/z/my-project/zoom-rental/public/icons/icon-512.png")
img.save("/home/z/my-project/zoom-rental/public/icons/icon-maskable-512.png")
print("icons OK")
