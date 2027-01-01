import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import api from "@/services/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

function messageRow({ _id, sender, receiver, content, createdAt, readAt }, id) {
  const mine = sender === id;
  return {
    id: _id, contactId: mine ? receiver : sender,
    mine, content, time: new Date(createdAt).toLocaleString(), readAt,
  };
}

export default function Communication() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const [result, setResult] = useState(null);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const url = `/exhibitors/${id}/messages`;
  const ownerId = id.toLowerCase();

  useEffect(() => {
    const controller = new AbortController();

    async function loadMessages() {
      try {
        const { data } = await api.get(url, { signal: controller.signal });
        const { contacts, messages } = data.data;
        const people = contacts.map(({ _id, companyName, name, role }) => ({
          id: _id, name: companyName || name || "Unknown contact", role,
        }));
        setResult({ id, contacts: people, messages: messages.map((message) => messageRow(message, ownerId)) });
      } catch (error) {
        if (controller.signal.aborted) return;
        const { data = {} } = error.response || {};
        setResult({ id, error: data.message || "Could not load messages." });
      }
    }

    loadMessages();
    return () => controller.abort();
  }, [id, ownerId, url]);

  const current = result && result.id === id ? result : {};
  const { contacts = [], messages = [] } = current;
  const contact = contacts.find(({ id }) => id === params.get("contact")) || contacts[0];
  const contactId = contact && contact.id;
  const thread = messages.filter((message) => message.contactId === contactId);
  const hasUnread = thread.some(({ mine, readAt }) => !mine && !readAt);
  const query = search.trim().toLowerCase();
  const visibleContacts = contacts.filter(({ name }) => name.toLowerCase().includes(query));

  useEffect(() => {
    if (!contactId || !hasUnread) return;
    const controller = new AbortController();

    async function markRead() {
      try {
        await api.patch(`${url}/${contactId}/read`, null, { signal: controller.signal });
        const readAt = new Date().toISOString();
        setResult((current) => {
          if (!current || current.id !== id || !current.messages) return current;
          return {
            ...current,
            messages: current.messages.map((message) => {
              if (message.contactId === contactId && !message.mine && !message.readAt) return { ...message, readAt };
              return message;
            }),
          };
        });
      } catch (error) {
        if (!controller.signal.aborted) {
          const { data = {} } = error.response || {};
          setError(data.message || "Could not mark messages as read.");
        }
      }
    }

    markRead();
    return () => controller.abort();
  }, [contactId, hasUnread, id, url]);

  async function sendMessage(event) {
    event.preventDefault();
    if (!contactId || sending) return;
    const form = event.currentTarget;
    const content = new FormData(form).get("content").trim();
    if (!content) {
      setError("Enter a message.");
      return;
    }

    setSending(true);
    setError("");
    try {
      const { data } = await api.post(url, { receiver: contactId, content });
      const message = messageRow(data.data, ownerId);
      setResult((current) => {
        if (!current || current.id !== id || !current.messages) return current;
        return { ...current, messages: [...current.messages, message] };
      });
      form.reset();
    } catch (error) {
      const { data = {} } = error.response || {};
      setError(data.message || "Could not send your message.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">Communication</h1>
      {!current.contacts && !current.error && <p>Loading conversations…</p>}
      {current.error && <p role="alert">{current.error}</p>}
      {current.contacts && (
        <div className="grid gap-4 lg:grid-cols-[1fr_2fr]">
          <Card>
            <CardHeader>
              <CardTitle><h2>Messages</h2></CardTitle>
              <Input aria-label="Search conversations" placeholder="Search conversations" value={search}
                onChange={(event) => setSearch(event.target.value)} />
            </CardHeader>
            <CardContent className="space-y-2">
              {!visibleContacts.length && <p>No contacts found.</p>}
              {visibleContacts.map(({ id, name, role }) => {
                const conversation = messages.filter(({ contactId }) => contactId === id);
                const last = conversation.at(-1);
                const unread = conversation.filter(({ mine, readAt }) => !mine && !readAt).length;
                return (
                  <button key={id} type="button" aria-pressed={contactId === id}
                    className={`block w-full rounded-md border p-2 text-left hover:bg-muted ${contactId === id ? "bg-muted" : ""}`}
                    onClick={() => { setError(""); setParams({ contact: id }); }}>
                    <span className="flex items-center justify-between gap-2 font-medium">
                      {name}{unread > 0 && <Badge>{unread}</Badge>}
                    </span>
                    <span className="block text-sm text-muted-foreground">{role === "admin" ? "Organizer" : "Exhibitor"}</span>
                    {last && <span className="block truncate text-sm">{last.content}</span>}
                  </button>
                );
              })}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle><h2>{contact ? contact.name : "Conversation"}</h2></CardTitle></CardHeader>
            <CardContent className="space-y-4">
              {!contact && <p>Select a contact to start a conversation.</p>}
              {contact && (
                <>
                  {!thread.length && <p>No messages yet.</p>}
                  <div className="max-h-96 space-y-2 overflow-auto">
                    {thread.map(({ id, mine, content, time }) => (
                      <div key={id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                        <div className="max-w-[85%] rounded-md bg-muted p-2">
                          <p className="whitespace-pre-wrap break-words">{content}</p>
                          <p className="text-xs text-muted-foreground">{time}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                  {error && <p role="alert">{error}</p>}
                  <form key={contactId} onSubmit={sendMessage} className="flex items-end gap-2">
                    <Textarea name="content" aria-label="Your message" placeholder="Type your message…" maxLength={2000} rows={2} required />
                    <Button type="submit" disabled={sending}>{sending ? "Sending…" : "Send"}</Button>
                  </form>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
