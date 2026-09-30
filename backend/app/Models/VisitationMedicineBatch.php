<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class VisitationMedicineBatch extends Model
{
    protected $fillable = [
        'visitation_medicine_id',
        'medicine_batch_id',
        'quantity',
    ];
}
