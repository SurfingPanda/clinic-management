<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\MedicineResource;
use App\Models\Medicine;
use App\Services\AuditLogger;
use Illuminate\Http\Request;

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

        $medicine = Medicine::create($this->attributes($validated));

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

        $oldStock = $medicine->stock;

        $medicine->update($this->attributes($validated));

        $description = "Updated medicine \"{$medicine->name}\"";
        if ($oldStock !== $medicine->stock) {
            $description .= " (stock {$oldStock} \u{2192} {$medicine->stock})";
        }

        AuditLogger::log('updated', 'Medicine', $medicine->id, $description);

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
