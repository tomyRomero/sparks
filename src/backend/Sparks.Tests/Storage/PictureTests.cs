using System.Net;
using System.Net.Http.Headers;
using System.Text;
using FluentAssertions;
using SkiaSharp;
using Sparks.Api.Storage.Models;
using Sparks.Tests.Infrastructure;

namespace Sparks.Tests.Storage;

public sealed class PictureTests(SparksApiFactory factory)
{
    private const string Place = "GPS 59.9139 N 10.7522 E";

    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    [Fact]
    public async Task A_phone_photo_is_kept_upright_small_enough_and_without_where_it_was_taken()
    {
        var response = await UploadAsync(PhonePhoto(3000, 1500));
        var stored = await factory.CreateClient().GetByteArrayAsync((await response.ReadAsync<UploadedImage>(Ct)).Url, Ct);

        Encoding.ASCII.GetString(stored).Should().NotContain(Place).And.NotContain("Exif");
        using var picture = SKBitmap.Decode(stored);
        (picture.Width, picture.Height).Should().Be((1024, 2048));
        // Red was on the left. A quarter turn clockwise puts it on top.
        picture.GetPixel(500, 100).Red.Should().BeGreaterThan(200);
        picture.GetPixel(500, 1900).Blue.Should().BeGreaterThan(200);
    }

    [Fact]
    public async Task A_picture_that_says_its_huge_is_refused()
    {
        var jpeg = PhonePhoto(8, 8);
        // The frame header (FF C0): its length and sample size, then height and width.
        var frame = jpeg.AsSpan().IndexOf((ReadOnlySpan<byte>)[0xFF, 0xC0]);
        jpeg[frame + 5] = jpeg[frame + 7] = 0xFF;

        var response = await UploadAsync(jpeg);

        response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
        (await response.ProblemCodeAsync(Ct)).Should().Be("IMAGE_TOO_LARGE");
    }

    private async Task<HttpResponseMessage> UploadAsync(byte[] file)
    {
        var (member, _) = await factory.SignedInClientAsync(Ct);
        var content = new ByteArrayContent(file);
        content.Headers.ContentType = new MediaTypeHeaderValue("image/jpeg");
        return await member.PostAsync("/api/v1/images", new MultipartFormDataContent { { content, "file", "photo.jpg" } }, Ct);
    }

    /// <summary>
    /// A JPEG as a phone held upright saves it: lying on its side, with a note to turn it and where it was taken.
    /// </summary>
    private static byte[] PhonePhoto(int width, int height)
    {
        using var surface = SKSurface.Create(new SKImageInfo(width, height));
        surface.Canvas.Clear(SKColors.Blue);
        using var red = new SKPaint { Color = SKColors.Red };
        surface.Canvas.DrawRect(0, 0, width / 2f, height, red);
        using var image = surface.Snapshot();
        using var jpeg = image.Encode(SKEncodedImageFormat.Jpeg, 90);

        byte[] exif =
        [
            .. "Exif\0\0"u8,
            // Big-endian TIFF with one entry: orientation (0x0112), a short, 6.
            .. "MM"u8, 0, 42, 0, 0, 0, 8, 0, 1, 0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, 6, 0, 0, 0, 0, 0, 0,
            .. Encoding.ASCII.GetBytes(Place),
        ];
        var bytes = jpeg.ToArray();
        return [.. bytes[..2], 0xFF, 0xE1, 0, (byte)(exif.Length + 2), .. exif, .. bytes[2..]];
    }
}
