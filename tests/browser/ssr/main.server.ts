import { bootstrapApplication, type BootstrapContext } from '@angular/platform-browser';
import { provideServerRendering, RenderMode, withRoutes } from '@angular/ssr';
import { provideUniversal } from '@ng-web-apis/universal';
import { appProviders, IntegrationApp } from './integration-app';

export default (context: BootstrapContext) =>
  bootstrapApplication(
    IntegrationApp,
    {
      providers: [
        ...appProviders,
        provideServerRendering(withRoutes([{ path: '', renderMode: RenderMode.Server }])),
        provideUniversal(),
      ],
    },
    context,
  );
