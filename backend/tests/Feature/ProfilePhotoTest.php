<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ProfilePhotoTest extends TestCase
{
    use RefreshDatabase;

    public function test_authenticated_user_can_upload_and_remove_a_profile_photo(): void
    {
        Storage::fake('public');
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $uploadResponse = $this->post('/api/me/photo', [
            'photo' => UploadedFile::fake()->image('avatar.jpg', 300, 300),
        ]);

        $uploadResponse
            ->assertOk()
            ->assertJsonPath('user.id', $user->id)
            ->assertJsonPath('user.profile_photo_url', fn ($url) => str_contains($url, '/storage/profile-photos/'));

        $storedPath = $user->fresh()->profile_photo_path;
        $this->assertNotNull($storedPath);
        Storage::disk('public')->assertExists($storedPath);

        $this->delete('/api/me/photo')
            ->assertOk()
            ->assertJsonPath('user.profile_photo_url', null);

        $this->assertNull($user->fresh()->profile_photo_path);
        Storage::disk('public')->assertMissing($storedPath);
    }

    public function test_profile_photo_must_be_a_supported_image_under_two_megabytes(): void
    {
        Storage::fake('public');
        Sanctum::actingAs(User::factory()->create());

        $this->post('/api/me/photo', [
            'photo' => UploadedFile::fake()->create('profile.gif', 100, 'image/gif'),
        ])->assertUnprocessable()->assertJsonValidationErrors('photo');

        $this->post('/api/me/photo', [
            'photo' => UploadedFile::fake()->image('profile.jpg')->size(2049),
        ])->assertUnprocessable()->assertJsonValidationErrors('photo');
    }
}
