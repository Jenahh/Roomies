import { TurboModuleRegistry, type TurboModule } from 'react-native';

interface SourceCodeModule extends TurboModule {
  getConstants(): { scriptURL: string };
}

export function presentationLoginUrl() {
  const bundleUrl = TurboModuleRegistry.get<SourceCodeModule>('SourceCode')?.getConstants().scriptURL;
  const metroOrigin = bundleUrl?.match(/^https?:\/\/[^/]+/)?.[0];
  if (!metroOrigin) throw new Error('Start the app from a local Expo development server.');
  return metroOrigin + '/api/presentation/login';
}
