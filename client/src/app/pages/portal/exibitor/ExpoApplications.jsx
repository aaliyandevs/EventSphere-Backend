import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import api from "@/services/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import useExhibitorBooths, { selectStyle } from "./useExhibitorBooths";

const statusVariants = {
  approved: "default",
  pending: "secondary",
  rejected: "destructive",
};

export default function ExpoApplications() {
  const { id } = useParams();
  const url = `/exhibitors/${id}/applications`;
  const [expoId, setExpoId] = useState("");
  const [result, setResult] = useState(null);
  const [refresh, setRefresh] = useState(0);
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const { expos, booths, loading: loadingExpos, error: expoError } = useExhibitorBooths(id, expoId);

  useEffect(() => {
    const controller = new AbortController();

    async function loadApplications() {
      try {
        const { data } = await api.get(url, { signal: controller.signal });
        const rows = data.data.map((application) => {
          const { _id, expo, products, boothPreference, createdAt, status, assignedBooths, documents, documentName, rejectionReason } = application;
          let expoTitle = "Expo unavailable";
          if (expo && expo.title) expoTitle = expo.title;

          let submittedDate = "—";
          if (createdAt) submittedDate = new Date(createdAt).toLocaleDateString();

          const productDetails = (products || "").trim();
          return {
            id: _id,
            expoTitle,
            products: productDetails || "No products or services listed.",
            boothPreference: boothPreference || "—",
            submittedDate,
            status,
            assignedBooths: (assignedBooths || []).join(", ") || "—",
            documents: documents || [],
            documentName,
            rejectionReason,
          };
        });

        setResult({ id, rows, message: "No applications yet." });
      } catch (error) {
        if (controller.signal.aborted) return;
        const { data = {} } = error.response || {};
        setResult({ id, rows: [], message: data.message || "Could not load applications." });
      }
    }

    loadApplications();
    return () => controller.abort();
  }, [id, url, refresh]);

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting) return;

    const formData = new FormData(event.currentTarget);
    setSubmitting(true);
    setSubmitError("");

    try {
      await api.post(url, formData);
      setRefresh((version) => version + 1);
      setOpen(false);
      setExpoId("");
    } catch (error) {
      const { data = {} } = error.response || {};
      setSubmitError(data.message || "Could not submit application.");
    } finally {
      setSubmitting(false);
    }
  }

  const options = expos.filter(({ status }) => status === "upcoming");
  const boothOptions = {};
  if (expoId) {
    for (const { zone, size } of booths) {
      const key = [zone, size].filter(Boolean).join("-").toLowerCase();
      boothOptions[key] = zone ? `Zone ${zone} — ${size}` : size;
    }
  }
  const expoMessage = expoError || (loadingExpos ? "Loading expos…" : "No upcoming expos found.");
  let rows = [];
  let message = "Loading applications…";
  if (result && result.id === id) {
    rows = result.rows;
    message = result.message;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">Expo Applications</h1>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger render={<Button />}>+ Apply for Expo</DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Apply for an Expo</DialogTitle>
              <DialogDescription>Select an upcoming expo to apply.</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="application-expo">Upcoming expo</Label>
                <select id="application-expo" name="expo" className={`w-full ${selectStyle}`} value={expoId}
                  onChange={(event) => setExpoId(event.target.value)} required>
                  <option value="" disabled>Choose an expo</option>
                  {options.map(({ id, title }) => (
                    <option key={id} value={id}>{title}</option>
                  ))}
                </select>
                {!options.length && <p role="status">{expoMessage}</p>}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="booth-preference">Preferred booth zone and size</Label>
                <select key={expoId} id="booth-preference" name="boothPreference" className={`w-full ${selectStyle}`} defaultValue="">
                  <option value="">Choose a booth preference</option>
                  {Object.entries(boothOptions).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="products">Products or services to showcase</Label>
                <Textarea id="products" name="products" rows={3} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="document">Supporting document</Label>
                <input id="document" name="document" type="file" required />
              </div>
              {submitError && <p role="alert">{submitError}</p>}
              <Button type="submit" disabled={submitting || !options.length}>
                {submitting ? "Submitting…" : "Submit Application"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <h2 className="font-semibold">Submitted Applications ({rows.length})</h2>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Expo Event</TableHead>
            <TableHead>Booth Preference</TableHead>
            <TableHead>Submitted</TableHead>
            <TableHead>Assigned Booth</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {!rows.length && (
            <TableRow>
              <TableCell colSpan={6}>{message}</TableCell>
            </TableRow>
          )}
          {rows.map(({ id, expoTitle, boothPreference, submittedDate, status, products, assignedBooths, documents, documentName, rejectionReason }) => (
            <TableRow key={id}>
              <TableCell>{expoTitle}</TableCell>
              <TableCell>{boothPreference}</TableCell>
              <TableCell>{submittedDate}</TableCell>
              <TableCell>{assignedBooths}</TableCell>
              <TableCell>
                <Badge variant={statusVariants[status]} className="capitalize">{status}</Badge>
              </TableCell>
              <TableCell>
                <Dialog>
                  <DialogTrigger render={<Button variant="outline" size="sm" />}>View</DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>{expoTitle}</DialogTitle>
                      <DialogDescription className="whitespace-pre-wrap break-words">
                        {products}
                      </DialogDescription>
                    </DialogHeader>
                    {rejectionReason && <p className="text-sm">{rejectionReason}</p>}
                    {documents.map((file) => {
                      if (!/^[a-f0-9]{32}$/.test(file)) return <p key={file} className="text-sm">{file}</p>;
                      return (
                        <a key={file} className="text-sm underline" href={api.getUri({ url: `${url}/${id}/documents/${file}` })}>
                          Download {documentName || "supporting document"}
                        </a>
                      );
                    })}
                  </DialogContent>
                </Dialog>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
