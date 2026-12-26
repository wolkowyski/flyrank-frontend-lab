import { useState } from "react";
import { COPIED, CopyLinkForm, TRACKS } from "../content";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

/*
  The same tabs and dialog, from shadcn/ui as the CLI generated them (playground/shadcn/components/ui).
  This file lives next to them so Tailwind's scanner, which only looks in playground/shadcn/,
  sees the utility classes used here.
*/

export function ShadcnDemo() {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  return (
    <div className="side-stack">
      <Tabs defaultValue="ai-fluency" className="w-full">
        <TabsList aria-label="FlyRank tracks, shadcn/ui version">
          {TRACKS.map((track) => (
            // shadcn's inactive tabs use text-foreground/60: 4.01:1 on bg-muted with these colors, under
            // the 4.5:1 WCAG AA asks for (axe caught it). muted-foreground reaches 5.6:1.
            <TabsTrigger key={track.id} value={track.id} className="text-muted-foreground">
              {track.label}
            </TabsTrigger>
          ))}
        </TabsList>
        {TRACKS.map((track) => (
          <TabsContent key={track.id} value={track.id} className="tab-panel">
            {track.content}
          </TabsContent>
        ))}
      </Tabs>

      <div className="dialog-row">
        <Dialog
          open={open}
          onOpenChange={(next) => {
            setOpen(next);
            if (next) setCopied(false);
          }}
        >
          <DialogTrigger asChild>
            <Button className="h-10 px-4 text-base">Copy the link to this piece</Button>
          </DialogTrigger>
          {/* shadcn's dialog has no height limit: on a phone on its side its ends were out of reach. */}
          <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto bg-[var(--paper)] sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Copy the submission link</DialogTitle>
              <DialogDescription>
                The link goes to your clipboard. Add a note if the reviewer should know something first.
              </DialogDescription>
            </DialogHeader>
            <CopyLinkForm
              onCopied={() => {
                setCopied(true);
                setOpen(false);
              }}
              cancel={
                <DialogClose asChild>
                  <Button variant="outline" className="h-10 px-4 text-base">
                    Cancel
                  </Button>
                </DialogClose>
              }
              submit={
                <Button type="submit" className="h-10 px-4 text-base">
                  Copy link
                </Button>
              }
            />
          </DialogContent>
        </Dialog>
        <output className="copy-status">{copied ? COPIED : ""}</output>
      </div>
    </div>
  );
}
