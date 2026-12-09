import type { Metadata } from 'next';
import { DirectoryPageView, directoryMetadata } from './directory-view';

export const revalidate = 600;

export function generateMetadata(): Promise<Metadata> {
  return directoryMetadata();
}

export default function DirectoryPage() {
  return <DirectoryPageView />;
}
