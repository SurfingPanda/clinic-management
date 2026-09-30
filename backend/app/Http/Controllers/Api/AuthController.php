<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\AuditLogger;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    private const MAX_LOGIN_ATTEMPTS = 5;

    private const LOCKOUT_SECONDS = 300;

    /**
     * Authenticate a user and issue an API token.
     */
    public function login(Request $request)
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
            'remember' => ['sometimes', 'boolean'],
        ]);

        $throttleKey = Str::lower($credentials['email']).'|'.$request->ip();

        if (RateLimiter::tooManyAttempts($throttleKey, self::MAX_LOGIN_ATTEMPTS)) {
            $seconds = RateLimiter::availableIn($throttleKey);

            return response()->json([
                'message' => 'Too many failed login attempts. Try again in '.ceil($seconds / 60).' minute(s).',
                'retry_after' => $seconds,
            ], 429)->header('Retry-After', $seconds);
        }

        $user = User::where('email', $credentials['email'])->first();

        if (! $user || ! Hash::check($credentials['password'], $user->password)) {
            RateLimiter::hit($throttleKey, self::LOCKOUT_SECONDS);

            if ($user && RateLimiter::tooManyAttempts($throttleKey, self::MAX_LOGIN_ATTEMPTS)) {
                AuditLogger::log(
                    'locked',
                    'User',
                    $user->id,
                    "Login locked for {$user->email} after ".self::MAX_LOGIN_ATTEMPTS." failed attempts from {$request->ip()}",
                    $user
                );
            }

            throw ValidationException::withMessages([
                'email' => ['The provided credentials are incorrect.'],
            ]);
        }

        if (! $user->is_active) {
            throw ValidationException::withMessages([
                'email' => ['This account has been disabled. Contact your administrator.'],
            ]);
        }

        RateLimiter::clear($throttleKey);

        // "Keep me signed in" grants a full 12-hour session; without it the token
        // is short-lived so it does not linger on a shared clinic workstation.
        $expiresAt = now()->addHours($request->boolean('remember', true) ? 12 : 2);

        $newToken = $user->createToken('spa-token', ['*'], $expiresAt);
        $newToken->accessToken->forceFill([
            'ip_address' => $request->ip(),
            'user_agent' => (string) $request->userAgent(),
        ])->save();

        return response()->json([
            'token' => $newToken->plainTextToken,
            'expires_at' => $expiresAt->toIso8601String(),
            'user' => $this->userPayload($user),
        ]);
    }

    /**
     * Revoke the token used for the current request.
     */
    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json(null, 204);
    }

    /**
     * Return the currently authenticated user.
     */
    public function me(Request $request)
    {
        $user = $request->user();

        return response()->json($this->userPayload($user));
    }

    /**
     * Update the authenticated user's own profile information.
     */
    public function updateProfile(Request $request)
    {
        $user = $request->user();

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', Rule::unique('users', 'email')->ignore($user->id)],
        ]);

        $user->update($validated);

        return response()->json([
            'user' => $this->userPayload($user),
        ]);
    }

    /**
     * Upload or replace the authenticated user's profile photo.
     */
    public function updateProfilePhoto(Request $request)
    {
        $validated = $request->validate([
            'photo' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
        ]);

        $user = $request->user();
        $oldPath = $user->profile_photo_path;
        $path = $validated['photo']->store('profile-photos', 'public');

        $user->update(['profile_photo_path' => $path]);

        if ($oldPath) {
            Storage::disk('public')->delete($oldPath);
        }

        return response()->json(['user' => $this->userPayload($user)]);
    }

    /**
     * Remove the authenticated user's profile photo.
     */
    public function destroyProfilePhoto(Request $request)
    {
        $user = $request->user();
        $oldPath = $user->profile_photo_path;

        $user->update(['profile_photo_path' => null]);

        if ($oldPath) {
            Storage::disk('public')->delete($oldPath);
        }

        return response()->json(['user' => $this->userPayload($user)]);
    }

    /**
     * Update the authenticated user's own password.
     */
    public function updatePassword(Request $request)
    {
        $user = $request->user();

        $validated = $request->validate([
            'currentPassword' => ['required', 'string'],
            'password' => ['required', 'string', 'min:8'],
        ]);

        if (! Hash::check($validated['currentPassword'], $user->password)) {
            throw ValidationException::withMessages([
                'currentPassword' => ['The current password is incorrect.'],
            ]);
        }

        $user->update(['password' => $validated['password']]);

        return response()->json(['message' => 'Password updated.']);
    }

    private function userPayload(User $user): array
    {
        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'role' => $user->role,
            'profile_photo_url' => $user->profile_photo_path
                ? Storage::disk('public')->url($user->profile_photo_path)
                : null,
        ];
    }
}
