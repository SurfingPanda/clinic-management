<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('incident_reports', function (Blueprint $table) {
            $table->id();
            $table->foreignId('employee_id')->nullable()->constrained()->nullOnDelete();
            $table->string('employee_name');
            $table->unsignedTinyInteger('age');
            $table->string('gender');
            $table->string('affected_body_part');
            $table->string('nature_of_injury');
            $table->date('accident_date');
            $table->time('accident_time');
            $table->string('location');
            $table->text('description');
            $table->text('treatment_performed');
            $table->string('nurse_name');
            $table->longText('nurse_signature');
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('incident_reports');
    }
};
