"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "cn";
import { Send } from "lucide-react";

import { ErrorState, LoadingState, StatusMessage } from "@/components/states";
import { Button } from "@/components/ui/button";
import { TextAreaField } from "@/components/ui/field";
import { getMessages, sendMessage } from "@/lib/api/matching";
import { appendText, MicButton } from "@/components/voice";
import { pl } from "@/lib/copy/pl";
import { formatWhen } from "@/lib/copy/format";
import type { Message } from "@/lib/types";
import { speak } from "@/lib/voice";

import { useNow } from "./hooks";

const POLL_MS = 2_500;

/**
 * Messages of one connection, polled every 2.5 s with `after` = last createdAt (§5.4).
 * Polling pauses while the tab is hidden. New messages from the other person are
 * announced politely (WCAG 4.1.3) and read aloud in voice mode.
 */
function useMessages(connectionId: string, myId: string, otherName: string, voiceMode: boolean) {
  const [messages, setMessages] = useState<Message[] | null>(null);
  const [error, setError] = useState(false);
  const [announce, setAnnounce] = useState<string | null>(null);
  const last = useRef<string | undefined>(undefined);

  const add = useCallback(
    (incoming: Message[], fromPoll: boolean) => {
      if (incoming.length === 0) return;
      setMessages((cur) => {
        const seen = new Set((cur ?? []).map((m) => m.id));
        const fresh = incoming.filter((m) => !seen.has(m.id));
        if (fresh.length === 0) return cur;
        return [...(cur ?? []), ...fresh].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      });
      last.current = incoming.reduce(
        (max, m) => (!max || m.createdAt > max ? m.createdAt : max),
        last.current,
      );
      if (fromPoll) {
        const theirs = incoming.filter((m) => m.senderId !== myId);
        if (theirs.length > 0) {
          setAnnounce(pl.chat.newMessages(theirs.length));
          if (voiceMode) void speak(pl.chat.newFrom(otherName, theirs[theirs.length - 1].body));
        }
      }
    },
    [myId, otherName, voiceMode],
  );

  useEffect(() => {
    let alive = true;
    let timer: ReturnType<typeof setTimeout>;
    let first = true;
    const tick = async () => {
      if (document.visibilityState === "visible" || first) {
        try {
          const batch = await getMessages(connectionId, last.current);
          if (!alive) return;
          if (first) setMessages((cur) => cur ?? []);
          add(batch, !first);
          setError(false);
          first = false;
        } catch {
          if (alive && first) setError(true);
        }
      }
      if (alive) timer = setTimeout(tick, POLL_MS);
    };
    void tick();
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [connectionId, add]);

  return { messages, error, announce, add };
}

export function Chat({
  connectionId,
  myId,
  otherName,
  canWrite,
  closedText,
  voiceMode,
}: {
  connectionId: string;
  myId: string;
  otherName: string;
  canWrite: boolean;
  closedText: string;
  voiceMode: boolean;
}) {
  const { messages, error, announce, add } = useMessages(connectionId, myId, otherName, voiceMode);
  const [text, setText] = useState("");
  // „Wyślij” turns disabled once the box is empty: put focus back in the box for the next message.
  const boxRef = useRef<HTMLTextAreaElement>(null);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const endRef = useRef<HTMLLIElement>(null);
  const now = useNow();
  const count = messages?.length ?? 0;

  // Follow new messages, but don't jump past the rest of the screen on first load.
  const seen = useRef(0);
  useEffect(() => {
    if (seen.current > 0 && count > seen.current) {
      endRef.current?.scrollIntoView({ block: "nearest" });
    }
    seen.current = count;
  }, [count]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body) return;
    setSending(true);
    setSendError(null);
    try {
      add([await sendMessage(connectionId, body)], false);
      setText("");
      boxRef.current?.focus();
    } catch {
      setSendError(pl.chat.sendFailed);
    } finally {
      setSending(false);
    }
  }

  return (
    <section aria-labelledby="chat-heading" className="flex flex-col gap-3">
      <h2 id="chat-heading" className="text-2xl font-bold">
        {pl.chat.title(otherName)}
      </h2>
      {error ? (
        <ErrorState />
      ) : messages === null ? (
        <LoadingState shape="chat" />
      ) : messages.length === 0 ? (
        <p className="text-muted-foreground">{pl.chat.empty}</p>
      ) : (
        <ol aria-label={pl.chat.log} className="flex flex-col gap-3">
          {messages.map((m) => {
            const mine = m.senderId === myId;
            return (
              <li
                key={m.id}
                className={cn(
                  "flex max-w-[85%] flex-col gap-1 rounded-(--radius) border-2 p-3",
                  /* Lista: my messages filled with the tint, the other person's on white. */
                  mine
                    ? "self-end border-transparent bg-primary text-primary-foreground contrast:border-foreground"
                    : "self-start border-transparent bg-card contrast:border-foreground",
                )}
              >
                <span className="text-sm font-bold">
                  {mine ? pl.chat.you : otherName}
                  {/* On the tinted bubble muted text drops below 7:1 in Prosty dark. */}
                  <span className={cn("font-normal", !mine && "text-muted-foreground")}>
                    {" · "}
                    <time dateTime={m.createdAt}>{formatWhen(m.createdAt, now)}</time>
                  </span>
                </span>
                <span className="[overflow-wrap:anywhere] whitespace-pre-wrap">{m.body}</span>
              </li>
            );
          })}
          <li ref={endRef} aria-hidden className="h-0" />
        </ol>
      )}
      <StatusMessage className="sr-only">{announce}</StatusMessage>

      {canWrite ? (
        <form onSubmit={(e) => void submit(e)} className="flex flex-col gap-3">
          <TextAreaField
            id="chat-message"
            ref={boxRef}
            label={pl.chat.label}
            placeholder={pl.chat.placeholder}
            value={text}
            rows={2}
            maxLength={2000}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) void submit(e);
            }}
            voice={
              <MicButton
                label={pl.chat.label}
                variant="secondary"
                onText={(t) => setText((cur) => appendText(cur, t))}
              />
            }
          />
          <Button type="submit" pending={sending} disabled={!text.trim()}>
            <Send aria-hidden />
            <span>{sending ? pl.chat.sending : pl.chat.send}</span>
          </Button>
          <StatusMessage className="text-(--danger)">{sendError}</StatusMessage>
        </form>
      ) : (
        <p className="rounded-(--radius) bg-muted p-4">{closedText}</p>
      )}
    </section>
  );
}
