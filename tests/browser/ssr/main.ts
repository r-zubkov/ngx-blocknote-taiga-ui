import { bootstrapApplication } from '@angular/platform-browser';
import { appProviders, IntegrationApp } from './integration-app';

void bootstrapApplication(IntegrationApp, { providers: appProviders });
