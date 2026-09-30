<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\MedicineResource;
use App\Models\Medicine;
use App\Services\AuditLogger;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class MedicineController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index()
    {
        return MedicineResource::collection(Medicine::allWithForecast());
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $validated = $request->validate($this->rules());

        $medicine = DB::transaction(function () use ($validated) {
            $medicine = Medicine::create([...$this->attributes($validated), 'stock' => 0, 'expiry_date' => null]);

            if ($validated['stock'] > 0) {
                $medicine->addBatch($validated['stock'], $validated['expiryDate'] ?? null);
            }

            return $medicine;
        })->load('batches');

        AuditLogger::log(
            'created',
            'Medicine',
            $medicine->id,
            "Added medicine \"{$medicine->name}\" to inventory"
        );

        return (new MedicineResource($medicine))->response()->setStatusCode(201);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, Medicine $medicine)
    {
        $validated = $request->validate($this->rules());

        [$medicine, $oldStock] = DB::transaction(function () use ($medicine, $validated) {
            $medicine = Medicine::whereKey($medicine->id)->lockForUpdate()->firstOrFail();
            $oldStock = $medicine->stock;

            $medicine->update([
                'name' => $validated['name'],
                'unit' => $validated['unit'],
                'status' => $validated['status'],
            ]);

            // Stock is kept per batch: a higher number receives a new batch, a
            // lower one writes stock off (earliest expiry first). To change a
            // single batch's expiry the item must have exactly one batch.
            $difference = $validated['stock'] - $medicine->stock;
            $expiry = $validated['expiryDate'] ?? null;

            if ($difference > 0) {
                $medicine->addBatch($difference, $expiry);
            } elseif ($difference < 0) {
                $medicine->deduct(-$difference, includeExpired: true);
            } else {
                $active = $medicine->batches()->where('quantity_remaining', '>', 0)->get();
                if ($active->count() === 1) {
                    $active->first()->update(['expiry_date' => $expiry]);
                    $medicine->refreshFromBatches();
                }
            }

            return [$medicine->load('batches'), $oldStock];
        });

        $description = "Updated medicine \"{$medicine->name}\"";
        if ($oldStock !== $medicine->stock) {
            $description .= " (stock {$oldStock} \u{2192} {$medicine->stock})";
        }

        AuditLogger::log('updated', 'Medicine', $medicine->id, $description);

        return new MedicineResource($medicine);
    }

    /**
     * Add received stock to an existing item.
     */
    public function restock(Request $request, Medicine $medicine)
    {
        $validated = $request->validate([
            'quantity' => ['required', 'integer', 'min:1', 'max:100000'],
            'expiryDate' => ['nullable', 'date', 'after:today'],
        ]);

        // Each restock is its own batch, so its expiry date is tracked separately.
        $medicine = DB::transaction(function () use ($medicine, $validated) {
            $locked = Medicine::whereKey($medicine->id)->lockForUpdate()->firstOrFail();
            $locked->addBatch($validated['quantity'], $validated['expiryDate'] ?? null);

            return $locked->load('batches');
        });

        $added = $validated['quantity'];
        $newStock = $medicine->stock;
        $oldStock = $newStock - $added;

        AuditLogger::log(
            'restocked',
            'Medicine',
            $medicine->id,
            "Restocked \"{$medicine->name}\" (+{$added}, stock {$oldStock} \u{2192} {$newStock})"
        );

        return new MedicineResource($medicine);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Medicine $medicine)
    {
        $name = $medicine->name;
        $id = $medicine->id;

        $medicine->delete();

        AuditLogger::log('deleted', 'Medicine', $id, "Deleted medicine \"{$name}\" from inventory");

        return response()->noContent();
    }

    /**
     * @return array<string, mixed>
     */
    private function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'unit' => ['required', 'string', 'max:50'],
            'stock' => ['required', 'integer', 'min:0'],
            'expiryDate' => ['nullable', 'date'],
            'status' => ['required', 'in:active,inactive'],
        ];
    }

    /**
     * @param  array<string, mixed>  $validated
     * @return array<string, mixed>
     */
    private function attributes(array $validated): array
    {
        return [
            'name' => $validated['name'],
            'unit' => $validated['unit'],
            'stock' => $validated['stock'],
            'expiry_date' => $validated['expiryDate'] ?? null,
            'status' => $validated['status'],
        ];
    }
}
