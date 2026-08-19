<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class VisitationMedicine extends Model
{
    protected $fillable = [
        'visitation_id',
        'medicine_id',
        'quantity',
    ];

    public function visitation(): BelongsTo
    {
        return $this->belongsTo(Visitation::class);
    }

    public function medicine(): BelongsTo
    {
        return $this->belongsTo(Medicine::class);
    }
}
