<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Visitation extends Model
{
    protected $fillable = [
        'date',
        'time',
        'patient_name',
        'department',
        'complaint',
        'assessment',
        'remarks',
        'medicine_id',
        'quantity',
        'employee_id',
    ];

    public function medicine(): BelongsTo
    {
        return $this->belongsTo(Medicine::class);
    }

    public function employee(): BelongsTo
    {
        return $this->belongsTo(Employee::class);
    }
}
