import { useLiveConnected } from "@/lib/realtime/live";
import { useOffline } from "@/lib/use-offline";

/** Whether a message can go. The live connection takes a while to notice that the network went, or misses it. */
export function useOnline(): boolean {
  const connected = useLiveConnected();
  const offline = useOffline();
  return connected && !offline;
}
