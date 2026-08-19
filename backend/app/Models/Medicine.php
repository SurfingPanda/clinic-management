<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class Medicine extends Model
{
    /**
     * Trailing window (in days) used to compute average daily usage.
     */
    public const FORECAST_WINDOW_DAYS = 30;

    /**
     * Flag a medicine as needing reorder when projected days remaining falls to or below this.
     */
    public const REORDER_THRESHOLD_DAYS = 14;

    /**
     * Flag a medicine as expiring soon when its expiry date is within this many days.
     */
    public const EXPIRY_WARNING_DAYS = 30;

    protected $fillable = [
        'name',
        'unit',
        'stock',
        'expiry_date',
        'status',
    ];

    protected $casts = [
        'expiry_date' => 'date',
    ];

    public function isExpired(): bool
    {
        return $this->expiry_date !== null && $this->expiry_date->isPast();
    }

    public function isExpiringSoon(): bool
    {
        return $this->expiry_date !== null
            && ! $this->isExpired()
            && now()->diffInDays($this->expiry_date, false) <= self::EXPIRY_WARNING_DAYS;
    }

    public function visitations(): HasMany
    {
        return $this->hasMany(VisitationMedicine::class);
    }

    /**
     * All medicines ordered by name, each annotated with forecast attributes
     * (avg_daily_usage, days_remaining, reorder_soon) computed from trailing
     * usage in the visitation_medicines table.
     */
    public static function allWithForecast(): Collection
    {
        $usage = VisitationMedicine::query()
            ->join('visitations', 'visitations.id', '=', 'visitation_medicines.visitation_id')
            ->select('visitation_medicines.medicine_id', DB::raw('SUM(visitation_medicines.quantity) as total_used'))
            ->whereNotNull('visitation_medicines.medicine_id')
            ->where('visitations.date', '>=', now()->subDays(self::FORECAST_WINDOW_DAYS)->toDateString())
            ->groupBy('visitation_medicines.medicine_id')
            ->pluck('total_used', 'medicine_id');

        return static::orderBy('name')->get()->each(function (self $medicine) use ($usage) {
            $totalUsed = (int) ($usage[$medicine->id] ?? 0);
            $avgDailyUsage = $totalUsed / self::FORECAST_WINDOW_DAYS;
            $daysRemaining = $avgDailyUsage > 0 ? (int) floor($medicine->stock / $avgDailyUsage) : null;

            $medicine->avg_daily_usage = $avgDailyUsage;
            $medicine->days_remaining = $daysRemaining;
            $medicine->reorder_soon = $medicine->status === 'active'
                && $daysRemaining !== null
                && $daysRemaining <= self::REORDER_THRESHOLD_DAYS;
        });
    }
}
