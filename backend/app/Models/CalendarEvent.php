<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CalendarEvent extends Model
{
    protected $fillable = [
        'title',
        'type',
        'date',
        'time',
        'employee_name',
        'department',
        'notes',
        'created_by',
    ];
}
