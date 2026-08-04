<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureAccountIsActive
{
    /**
     * Revoke access immediately if the authenticated user has been disabled,
     * rather than waiting for their token to expire or their next login.
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if ($user && ! $user->is_active) {
            $user->currentAccessToken()?->delete();

            return response()->json([
                'message' => 'This account has been disabled. Contact your administrator.',
            ], 403);
        }

        return $next($request);
    }
}
