<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class BloodPressureRecord extends Model
{
    protected $fillable = [
        'date',
        'employee_name',
        'department',
        'systolic',
        'diastolic',
        'signature',
        'employee_id',
    ];

    public function employee(): BelongsTo
    {
        return $this->belongsTo(Employee::class);
    }
}
