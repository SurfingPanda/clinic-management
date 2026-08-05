<?php

namespace App\Services;

use App\Models\AuditLog;
use App\Models\User;

class AuditLogger
{
    /**
     * Record an audit log entry for the currently authenticated user (or an
     * explicitly given one, e.g. when logging from inside a model method).
     */
    public static function log(
        string $action,
        string $subjectType,
        ?int $subjectId,
        string $description,
        ?User $user = null
    ): void {
        $user ??= auth()->user();

        AuditLog::create([
            'user_id' => $user?->id,
            'user_name' => $user?->name ?? 'System',
            'action' => $action,
            'subject_type' => $subjectType,
            'subject_id' => $subjectId,
            'description' => $description,
        ]);
    }
}
