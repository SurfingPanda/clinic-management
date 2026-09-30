<?php

namespace Tests\Feature;

use App\Models\Medicine;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class MedicineBatchTest extends TestCase
{
    use RefreshDatabase;

    private function medicineWithStock(int $qty, ?string $expiry): Medicine
    {
        $medicine = Medicine::create(['name' => 'Paracetamol', 'unit' => 'tablet', 'stock' => 0, 'status' => 'active']);
        $medicine->addBatch($qty, $expiry);

        return $medicine;
    }

    public function test_restock_creates_a_separate_batch_and_keeps_earliest_expiry(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => 'staff', 'is_active' => true]));
        $medicine = $this->medicineWithStock(10, now()->addMonths(2)->toDateString());

        $this->postJson("/api/medicines/{$medicine->id}/restock", [
            'quantity' => 20,
            'expiryDate' => now()->addMonths(6)->toDateString(),
        ])
            ->assertOk()
            ->assertJsonPath('data.stock', 30)
            ->assertJsonPath('data.expiryDate', now()->addMonths(2)->toDateString())
            ->assertJsonCount(2, 'data.batches');
    }

    public function test_dispensing_uses_earliest_expiring_batch_first_and_skips_expired(): void
    {
        $medicine = $this->medicineWithStock(5, now()->subDay()->toDateString());
        $medicine->addBatch(10, now()->addMonths(6)->toDateString());
        $medicine->addBatch(10, now()->addMonths(1)->toDateString());

        $this->assertSame(20, $medicine->usableStock());

        $allocation = $medicine->deduct(12);

        $batches = $medicine->batches()->orderBy('id')->get();
        $this->assertSame(5, $batches[0]->quantity_remaining); // expired, untouched
        $this->assertSame(8, $batches[1]->quantity_remaining); // later expiry, 2 taken
        $this->assertSame(0, $batches[2]->quantity_remaining); // earliest valid, emptied first
        $this->assertSame(13, $medicine->fresh()->stock);

        $medicine->returnToBatches($allocation);
        $this->assertSame(25, $medicine->fresh()->stock);
    }
}
