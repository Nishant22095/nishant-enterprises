from PIL import Image, ImageOps
from pathlib import Path

folder = Path(__file__).resolve().parent / "images"

original_size = 0
compressed_size = 0
count = 0

for file in folder.rglob("*"):

    if file.suffix.lower() not in (".jpg", ".jpeg", ".png"):
        continue

    output = file.with_suffix(".webp")

    try:
        with Image.open(file) as source:
            img = ImageOps.exif_transpose(source)
            img.thumbnail((1600, 1600), Image.Resampling.LANCZOS)

            img = img.convert("RGB")

            img.save(
                output,
                "WEBP",
                quality=80,
                method=6
            )

        original_size += file.stat().st_size
        compressed_size += output.stat().st_size
        count += 1

        print(f"Converted: {file.name} -> {output.name}")

    except Exception as e:
        print(f"Error: {file.name}: {e}")

print("\n===== OPTIMIZATION REPORT =====")
print(f"Total photos converted: {count}")
print(f"Original size: {original_size / 1024**2:.2f} MB")
print(f"Compressed size: {compressed_size / 1024**2:.2f} MB")

if original_size:
    reduction = (1 - compressed_size / original_size) * 100
    print(f"Size reduction: {reduction:.2f}%")