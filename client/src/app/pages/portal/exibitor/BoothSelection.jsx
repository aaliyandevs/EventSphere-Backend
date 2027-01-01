import { useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import api from "@/services/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import useExhibitorBooths, { selectStyle } from "./useExhibitorBooths";

export default function BoothSelection() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const { expos, expo, booths, canReserve, error, loading, refresh } = useExhibitorBooths(id, params.get("expo"));
  const [zone, setZone] = useState("");
  const [size, setSize] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const zones = [...new Set(booths.map((booth) => booth.zone).filter(Boolean))];
  const sizes = [...new Set(booths.map((booth) => booth.size))];
  const filtered = booths.filter((booth) => (!zone || booth.zone === zone) && (!size || booth.size === size));
  const openBooth = filtered.find((booth) => booth.status === "available");
  const booth = booths.find((item) => item.id === params.get("booth"));
  const showForm = Boolean(booth && (booth.mine || (canReserve && booth.status === "available")));

  function selectBooth(boothId) {
    setFormError("");
    setParams(boothId ? { expo: expo.id, booth: boothId } : { expo: expo.id });
  }

  async function saveBooth(event) {
    event.preventDefault();
    if (!showForm || saving) return;

    const fields = new FormData(event.currentTarget);
    const details = {
      products: String(fields.get("products")).split("\n"),
      staff: String(fields.get("staff")).split("\n"),
    };
    const url = `/exhibitors/${id}/booths/${booth.id}`;
    setSaving(true);
    setFormError("");

    try {
      if (booth.mine) {
        await api.patch(url, details);
      } else {
        await api.post(`${url}/reserve`, details);
      }
      refresh();
      selectBooth("");
    } catch (error) {
      const { data = {}, status } = error.response || {};
      setFormError(data.message || "Could not save the booth.");
      if (status === 409) refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Booth Selection</h1>
        <Button disabled={!canReserve || !openBooth} onClick={() => selectBooth(openBooth.id)}>Reserve Booth</Button>
      </div>

      {loading && <p>Loading booths…</p>}
      {error && <p role="alert">{error}</p>}
      {!loading && !error && !expo && <p>No expos found.</p>}
      {expo && (
        <>
          <div className="flex flex-wrap gap-3">
            <select aria-label="Expo" className={selectStyle} value={expo.id} onChange={(event) => {
              setZone("");
              setSize("");
              setParams({ expo: event.target.value });
            }}>
              {expos.map(({ id, title }) => <option key={id} value={id}>{title}</option>)}
            </select>
            <select aria-label="Booth zone" className={selectStyle} value={zone} onChange={(event) => setZone(event.target.value)}>
              <option value="">All zones</option>
              {zones.map((zone) => <option key={zone} value={zone}>Zone {zone}</option>)}
            </select>
            <select aria-label="Booth size" className={selectStyle} value={size} onChange={(event) => setSize(event.target.value)}>
              <option value="">All sizes</option>
              {sizes.map((size) => <option key={size} value={size}>{size}</option>)}
            </select>
          </div>
          {!canReserve && <p className="text-sm text-muted-foreground">Reservations require an approved application for an open expo.</p>}
          {!filtered.length && <p>No booths match your selection.</p>}
          {formError && !showForm && <p role="alert">{formError}</p>}
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
            {filtered.map(({ id, boothNumber, size, zone, status, mine }) => (
              <article key={id} className="space-y-2 rounded-lg border p-4">
                <p className="font-medium">{boothNumber}</p>
                <p className="text-sm text-muted-foreground">{zone && `Zone ${zone} · `}{size}</p>
                <Badge variant="secondary" className="capitalize">{mine ? "Your booth" : status}</Badge>
                {(mine || (canReserve && status === "available")) && (
                  <Button className="block" variant="outline" size="sm" onClick={() => selectBooth(id)}>
                    {mine ? "Manage Booth Details" : `Reserve ${boothNumber}`}
                  </Button>
                )}
              </article>
            ))}
          </div>
        </>
      )}

      {showForm && (
        <Dialog open onOpenChange={(open) => { if (!open && !saving) selectBooth(""); }}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{booth.mine ? "Manage Booth" : "Reserve Booth"} {booth.boothNumber}</DialogTitle>
              <DialogDescription>Enter one product or staff name per line.</DialogDescription>
            </DialogHeader>
            <form onSubmit={saveBooth} className="space-y-3">
              <Label htmlFor="booth-products">Products and services</Label>
              <Textarea id="booth-products" name="products" defaultValue={booth.products.join("\n")} />
              <Label htmlFor="booth-staff">Staff names</Label>
              <Textarea id="booth-staff" name="staff" defaultValue={booth.staff.join("\n")} />
              {formError && <p role="alert">{formError}</p>}
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" disabled={saving} onClick={() => selectBooth("")}>Cancel</Button>
                <Button type="submit" disabled={saving}>{booth.mine ? "Save Changes" : "Confirm Reservation"}</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
