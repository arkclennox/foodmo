import { toCardData } from '@/lib/listing-index';
import { getHomepageFeaturedListings } from '@/lib/queries';

// Emitted as /data/pilihan.json by the static export; the 404 page loads it.
export const dynamic = 'force-static';

export async function GET() {
  return Response.json((await getHomepageFeaturedListings()).map(toCardData));
}
