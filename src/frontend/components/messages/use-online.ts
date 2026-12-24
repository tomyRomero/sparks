import { useLiveConnected } from "@/lib/realtime/live";
import { useOffline } from "@/lib/use-offline";

/** The live connection can take a while to notice that the network went. */
export function useOnline(): boolean {
  const connected = useLiveConnected();
  const offline = useOffline();
  return connected && !offline;
}
