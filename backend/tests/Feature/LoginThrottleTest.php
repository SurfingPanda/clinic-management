<?php

namespace Tests\Feature;

use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class LoginThrottleTest extends TestCase
{
    use RefreshDatabase;

    public function test_login_locks_out_after_five_failed_attempts_and_logs_it(): void
    {
        $user = User::factory()->create(['password' => 'correct-password']);

        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/login', ['email' => $user->email, 'password' => 'wrong'])
                ->assertStatus(422);
        }

        $this->postJson('/api/login', ['email' => $user->email, 'password' => 'correct-password'])
            ->assertStatus(429)
            ->assertHeader('Retry-After');

        $this->assertDatabaseHas('audit_logs', ['action' => 'locked', 'subject_id' => $user->id]);
        $this->assertSame(1, AuditLog::where('action', 'locked')->count());
    }

    public function test_successful_login_resets_failed_attempts(): void
    {
        $user = User::factory()->create(['password' => 'correct-password']);

        for ($i = 0; $i < 4; $i++) {
            $this->postJson('/api/login', ['email' => $user->email, 'password' => 'wrong']);
        }

        $this->postJson('/api/login', ['email' => $user->email, 'password' => 'correct-password'])->assertOk();
        $this->postJson('/api/login', ['email' => $user->email, 'password' => 'wrong'])->assertStatus(422);
    }
}
