import { useRouter } from "next/navigation";

/** Goes back, or to `fallback` when there's no history (a shared link). */
export function useGoBack(fallback: string) {
  const router = useRouter();
  return () => (window.history.length > 1 ? router.back() : router.push(fallback));
}
