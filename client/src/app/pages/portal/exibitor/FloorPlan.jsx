import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import useExhibitorBooths, { selectStyle } from "./useExhibitorBooths";

function hasPosition({ position }) {
  if (!position) return false;
  const { x, y, width, height } = position;
  return [x, y, width, height].every(Number.isFinite) && width > 0 && height > 0;
}

function areNeighbors(first, second) {
  if (!hasPosition(first) || !hasPosition(second) || first.id === second.id) return false;
  const a = first.position;
  const b = second.position;
  return a.x <= b.x + b.width && b.x <= a.x + a.width
    && a.y <= b.y + b.height && b.y <= a.y + a.height;
}

export default function FloorPlan() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const { expos, expo, booths, canReserve, loading, error } = useExhibitorBooths(id, params.get("expo"));
  const [selectedId, setSelectedId] = useState("");
  const selected = booths.find((booth) => booth.id === selectedId);
  const mine = booths.find((booth) => booth.mine);
  const neighbors = selected ? booths.filter((booth) => areNeighbors(selected, booth)) : [];
  const positioned = booths.filter(hasPosition);
  const unpositioned = booths.filter((booth) => !hasPosition(booth));
  const left = Math.min(...positioned.map(({ position }) => position.x));
  const top = Math.min(...positioned.map(({ position }) => position.y));
  const width = Math.max(...positioned.map(({ position }) => position.x + position.width)) - left;
  const height = Math.max(...positioned.map(({ position }) => position.y + position.height)) - top;
  const base = `/portal/exhibitor/${id}`;

  function boothTile(booth, style) {
    const { id, boothNumber, size, status, mine } = booth;
    let color = "bg-amber-100 text-amber-900";
    if (status === "available") color = "bg-emerald-100 text-emerald-900";
    if (mine) color = "bg-blue-100 text-blue-900";
    return (
      <button key={id} type="button" onClick={() => setSelectedId(id)} style={style}
        className={`overflow-hidden rounded-md border p-2 text-left text-sm hover:ring-2 hover:ring-ring ${color}`}>
        <span className="block font-semibold">{boothNumber}</span>
        <span>{size} · {mine ? "Your booth" : status}</span>
      </button>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Floor Plan</h1>
        <Button disabled={!mine} onClick={() => setSelectedId(mine.id)}>View My Booth</Button>
      </div>
      {loading && <p>Loading floor plan…</p>}
      {error && <p role="alert">{error}</p>}
      {!loading && !error && !expo && <p>No expos found.</p>}
      {expo && (
        <>
          <select aria-label="Expo" className={selectStyle} value={expo.id} onChange={(event) => {
            setSelectedId("");
            setParams({ expo: event.target.value });
          }}>
            {expos.map(({ id, title }) => <option key={id} value={id}>{title}</option>)}
          </select>
          {expo.floorPlan && <img src={expo.floorPlan} alt={`${expo.title} floor plan`} className="max-h-96 rounded-lg object-contain" />}
          {!booths.length && <p>No booths have been added for this expo.</p>}
        </>
      )}
      {positioned.length > 0 && (
        <div className="overflow-auto rounded-lg border bg-muted p-2">
          <div className="relative min-w-[320px]" style={{ aspectRatio: `${width} / ${height}` }}>
            {positioned.map((booth) => {
              const { x, y, width: boothWidth, height: boothHeight } = booth.position;
              return boothTile(booth, {
                position: "absolute", left: `${100 * (x - left) / width}%`, top: `${100 * (y - top) / height}%`,
                width: `${100 * boothWidth / width}%`, height: `${100 * boothHeight / height}%`,
              });
            })}
          </div>
        </div>
      )}
      {unpositioned.length > 0 && (
        <div className="grid grid-cols-2 gap-2 md:grid-cols-4">{unpositioned.map((booth) => boothTile(booth))}</div>
      )}

      {selected && (
        <Dialog open onOpenChange={(open) => { if (!open) setSelectedId(""); }}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Booth {selected.boothNumber}</DialogTitle>
              <DialogDescription>{selected.size} · {selected.ownerName || "Unassigned"}</DialogDescription>
            </DialogHeader>
            <Badge className="capitalize" variant="secondary">{selected.mine ? "Your booth" : selected.status}</Badge>
            {selected.products.length > 0 && <p>Products and services: {selected.products.join(", ")}</p>}
            {selected.staff.length > 0 && <p>Staff: {selected.staff.join(", ")}</p>}
            <p>Neighbors: {neighbors.map(({ boothNumber }) => boothNumber).join(", ") || "None shown"}</p>
            <div className="flex flex-wrap gap-2">
              {(selected.mine || (canReserve && selected.status === "available")) && (
                <Link className={buttonVariants()} to={`${base}/booth-selection?expo=${expo.id}&booth=${selected.id}`}>
                  {selected.mine ? "Manage Booth Details" : "Request This Booth"}
                </Link>
              )}
              {selected.mine && neighbors.filter(({ ownerId }) => ownerId && ownerId !== id.toLowerCase())
                .map(({ id: boothId, ownerId, ownerName }) => (
                  <Link key={boothId} className={buttonVariants({ variant: "outline" })} to={`${base}/communication?contact=${ownerId}`}>
                    Message {ownerName}
                  </Link>
                ))}
              <Button variant="ghost" onClick={() => setSelectedId("")}>Close</Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
