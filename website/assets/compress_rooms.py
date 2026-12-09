from PIL import Image, ImageOps
from pathlib import Path

SOURCE_DIR = Path("rooms")
OUTPUT_DIR = Path("rooms_web")

MAX_WIDTH = 1600
MAX_HEIGHT = 1600
WEBP_QUALITY = 80
WEBP_METHOD = 6

SUPPORTED_EXTENSIONS = {
    ".jpg", ".jpeg", ".png", ".webp",
    ".JPG", ".JPEG", ".PNG", ".WEBP"
}


def format_size(size_bytes: int) -> str:
    if size_bytes < 1024:
        return f"{size_bytes} B"
    if size_bytes < 1024 * 1024:
        return f"{size_bytes / 1024:.1f} KB"
    return f"{size_bytes / (1024 * 1024):.2f} MB"


def optimize_image(input_path: Path, output_path: Path):
    original_size = input_path.stat().st_size

    with Image.open(input_path) as img:
        img = ImageOps.exif_transpose(img)

        if img.mode in ("RGBA", "LA"):
            working_image = img.convert("RGBA")
        else:
            working_image = img.convert("RGB")

        working_image.thumbnail(
            (MAX_WIDTH, MAX_HEIGHT),
            Image.Resampling.LANCZOS
        )

        output_path.parent.mkdir(parents=True, exist_ok=True)

        working_image.save(
            output_path,
            format="WEBP",
            quality=WEBP_QUALITY,
            method=WEBP_METHOD
        )

        width, height = working_image.size

    optimized_size = output_path.stat().st_size

    return original_size, optimized_size, width, height


def main():
    print("=" * 70)
    print("MONMEN HOMESTAY - IMAGE OPTIMIZER")
    print("=" * 70)

    if not SOURCE_DIR.exists():
        print()
        print(f'KHONG TIM THAY thu muc "{SOURCE_DIR}"')
        print("Hay dat file compress_rooms.py cung cap voi folder rooms.")
        return

    print(f"Nguon anh : {SOURCE_DIR.resolve()}")
    print(f"Thu muc ra: {OUTPUT_DIR.resolve()}")
    print(f"Max size   : {MAX_WIDTH} x {MAX_HEIGHT}px")
    print(f"WebP quality: {WEBP_QUALITY}")
    print()

    files = [
        file_path
        for file_path in SOURCE_DIR.rglob("*")
        if file_path.is_file() and file_path.suffix in SUPPORTED_EXTENSIONS
    ]

    if not files:
        print("Khong tim thay anh nao de xu ly.")
        return

    total_original = 0
    total_optimized = 0
    success_count = 0
    failed_count = 0

    for index, input_path in enumerate(files, start=1):
        relative_path = input_path.relative_to(SOURCE_DIR)
        output_path = OUTPUT_DIR / relative_path.with_suffix(".webp")

        try:
            original_size, optimized_size, width, height = optimize_image(
                input_path,
                output_path
            )

            total_original += original_size
            total_optimized += optimized_size
            success_count += 1

            reduction = 0
            if original_size > 0:
                reduction = (1 - optimized_size / original_size) * 100

            print(f"[{index}/{len(files)}] OK")
            print(f"  {input_path}")
            print(f"  -> {output_path}")
            print(
                f"  {format_size(original_size)} -> {format_size(optimized_size)}"
                f" | giam {reduction:.1f}% | {width}x{height}px"
            )
            print()

        except Exception as error:
            failed_count += 1
            print(f"[{index}/{len(files)}] ERROR")
            print(f"  {input_path}")
            print(f"  {error}")
            print()

    print("=" * 70)
    print("HOAN THANH")
    print("=" * 70)
    print(f"Thanh cong : {success_count}")
    print(f"Loi        : {failed_count}")
    print(f"Dung luong goc : {format_size(total_original)}")
    print(f"Dung luong moi : {format_size(total_optimized)}")

    if total_original > 0:
        total_reduction = (1 - total_optimized / total_original) * 100
        print(f"Giam tong cong : {total_reduction:.1f}%")

    print()
    print(f'Anh web nam trong folder: "{OUTPUT_DIR}"')
    print("Script KHONG xoa hoac ghi de anh goc.")


if __name__ == "__main__":
    main()