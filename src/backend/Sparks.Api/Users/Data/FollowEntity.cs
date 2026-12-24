namespace Sparks.Api.Users.Data;

public class FollowEntity
{
    public long FollowerId { get; set; }
    public UserEntity Follower { get; set; } = null!;

    public long FolloweeId { get; set; }
    public UserEntity Followee { get; set; } = null!;

    public DateTime CreatedAt { get; set; }
}
