using SkiaSharp;

namespace Sparks.Api.Storage.Services;

public sealed record RedrawnImage(byte[] Bytes, ImageFormat Format, int Width, int Height);

/// <summary>
/// Drawing an image again from its pixels leaves behind what a camera wrote into the file, such as where it was
/// taken.
/// </summary>
public static class ImageRedrawer
{
    /// <summary>More than a phone's usual photo. A pixel takes four bytes once decoded.</summary>
    private const long MaxPixels = 30_000_000;

    private const int Quality = 88;

    /// <summary>One large image can take 150 MB while it's drawn.</summary>
    private static readonly SemaphoreSlim Turns = new(2);

    public static async Task<RedrawnImage> RedrawAsync(Stream content, int maxSide, CancellationToken ct)
    {
        await Turns.WaitAsync(ct);
        try
        {
            using var file = SKData.Create(content);
            // Checked first, since Skia reads more formats than Sparks accepts.
            var format = ImageFormats.Detect(file.AsSpan()) ?? throw StorageErrors.UnsupportedImage();
            var (pixels, origin) = Decode(file);
            using (pixels)
            {
                // Only a GIF's first frame is drawn, and PNG keeps that exactly.
                return Draw(pixels, origin, maxSide, format == ImageFormat.Gif ? ImageFormat.Png : format);
            }
        }
        finally
        {
            Turns.Release();
        }
    }

    private static (SKBitmap Pixels, SKEncodedOrigin Origin) Decode(SKData file)
    {
        // Reads only the header. A small file can decode to an enormous picture.
        using var codec = SKCodec.Create(file) ?? throw StorageErrors.UnreadableImage();
        var size = codec.Info.Size;
        if ((long)size.Width * size.Height > MaxPixels)
        {
            throw StorageErrors.TooManyPixels(MaxPixels);
        }

        var alpha = codec.Info.IsOpaque ? SKAlphaType.Opaque : SKAlphaType.Premul;
        var pixels = new SKBitmap(new SKImageInfo(size.Width, size.Height, SKColorType.Rgba8888, alpha, SKColorSpace.CreateSrgb()));
        if (codec.GetPixels(pixels.Info, pixels.GetPixels()) != SKCodecResult.Success)
        {
            pixels.Dispose();
            throw StorageErrors.UnreadableImage();
        }

        return (pixels, codec.EncodedOrigin);
    }

    private static RedrawnImage Draw(SKBitmap source, SKEncodedOrigin origin, int maxSide, ImageFormat format)
    {
        var turned = Turn(origin, source.Width, source.Height);
        var upright = turned.MapRect(new SKRect(0, 0, source.Width, source.Height));
        var scale = Math.Min(1, maxSide / Math.Max(upright.Width, upright.Height));
        var width = Math.Max(1, (int)MathF.Round(upright.Width * scale));
        var height = Math.Max(1, (int)MathF.Round(upright.Height * scale));

        // Browsers read an image without a color profile as sRGB.
        using var surface = SKSurface.Create(new SKImageInfo(width, height, SKColorType.Rgba8888, source.AlphaType))
            ?? throw new InvalidOperationException("Skia couldn't make a surface to draw an image on.");
        surface.Canvas.SetMatrix(turned.PostConcat(SKMatrix.CreateScale(width / upright.Width, height / upright.Height)));
        using var pixels = source.PeekPixels();
        using var image = SKImage.FromPixels(pixels);
        surface.Canvas.DrawImage(image, 0, 0, new SKSamplingOptions(SKFilterMode.Linear, SKMipmapMode.Linear));

        using var drawn = surface.Snapshot();
        using var bytes = drawn.Encode(EncodedFormat(format), Quality);
        return new RedrawnImage(bytes.ToArray(), format, width, height);
    }

    private static SKMatrix Turn(SKEncodedOrigin origin, int width, int height) => origin switch
    {
        SKEncodedOrigin.TopRight => new SKMatrix(-1, 0, width, 0, 1, 0, 0, 0, 1),
        SKEncodedOrigin.BottomRight => new SKMatrix(-1, 0, width, 0, -1, height, 0, 0, 1),
        SKEncodedOrigin.BottomLeft => new SKMatrix(1, 0, 0, 0, -1, height, 0, 0, 1),
        SKEncodedOrigin.LeftTop => new SKMatrix(0, 1, 0, 1, 0, 0, 0, 0, 1),
        SKEncodedOrigin.RightTop => new SKMatrix(0, -1, height, 1, 0, 0, 0, 0, 1),
        SKEncodedOrigin.RightBottom => new SKMatrix(0, -1, height, -1, 0, width, 0, 0, 1),
        SKEncodedOrigin.LeftBottom => new SKMatrix(0, 1, 0, -1, 0, width, 0, 0, 1),
        _ => SKMatrix.Identity,
    };

    private static SKEncodedImageFormat EncodedFormat(ImageFormat format) => format switch
    {
        ImageFormat.Png => SKEncodedImageFormat.Png,
        ImageFormat.Jpeg => SKEncodedImageFormat.Jpeg,
        ImageFormat.WebP => SKEncodedImageFormat.Webp,
        _ => throw new ArgumentOutOfRangeException(nameof(format)),
    };
}
