<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('medicine_batches', function (Blueprint $table) {
            $table->id();
            $table->foreignId('medicine_id')->constrained()->cascadeOnDelete();
            $table->unsignedInteger('quantity_received');
            $table->unsignedInteger('quantity_remaining');
            $table->date('expiry_date')->nullable();
            $table->date('received_at');
            $table->timestamps();

            $table->index(['medicine_id', 'expiry_date']);
        });

        // Which batches each dispensed line drew from, so editing a visitation
        // returns stock to the batches it actually came from.
        Schema::create('visitation_medicine_batches', function (Blueprint $table) {
            $table->id();
            $table->foreignId('visitation_medicine_id')->constrained()->cascadeOnDelete();
            $table->foreignId('medicine_batch_id')->constrained()->cascadeOnDelete();
            $table->unsignedInteger('quantity');
            $table->timestamps();
        });

        // Existing stock becomes one opening batch per medicine, carrying the
        // medicine's current expiry date.
        DB::table('medicines')
            ->where('stock', '>', 0)
            ->orderBy('id')
            ->each(function (object $medicine) {
                DB::table('medicine_batches')->insert([
                    'medicine_id' => $medicine->id,
                    'quantity_received' => $medicine->stock,
                    'quantity_remaining' => $medicine->stock,
                    'expiry_date' => $medicine->expiry_date,
                    'received_at' => now()->toDateString(),
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('visitation_medicine_batches');
        Schema::dropIfExists('medicine_batches');
    }
};
