<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class UserController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index()
    {
        return UserResource::collection(User::orderBy('name')->get());
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8'],
            'role' => ['required', 'in:admin,staff'],
        ]);

        $user = User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'password' => $validated['password'],
            'role' => $validated['role'],
            'is_active' => true,
        ]);

        return (new UserResource($user))->response()->setStatusCode(201);
    }

    /**
     * Reset the specified user's password.
     */
    public function resetPassword(Request $request, User $user)
    {
        $validated = $request->validate([
            'password' => ['required', 'string', 'min:8'],
        ]);

        $user->update(['password' => $validated['password']]);

        return new UserResource($user);
    }

    /**
     * Enable or disable the specified user's account.
     */
    public function updateStatus(Request $request, User $user)
    {
        $validated = $request->validate([
            'isActive' => ['required', 'boolean'],
        ]);

        if (! $validated['isActive'] && $user->id === $request->user()->id) {
            throw ValidationException::withMessages([
                'isActive' => ['You cannot disable your own account.'],
            ]);
        }

        $user->update(['is_active' => $validated['isActive']]);

        return new UserResource($user);
    }
}
