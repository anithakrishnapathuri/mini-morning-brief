import { INestApplication, ValidationPipe } from '@nestjs/common';

/** Shared by main.ts and the integration tests, so both run the same setup. */
export function configureApp(app: INestApplication): void {
  app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true, stopAtFirstError: true }));
  app.enableShutdownHooks();
}
