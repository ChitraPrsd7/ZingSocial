// src/app/shared/pipes/time-ago.pipe.ts (assuming it's in shared)
import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'timeAgo',
  standalone: false
})
export class TimeAgoPipe implements PipeTransform {
  transform(value: string): string {
    // Assuming value is like "Just now", "5 minutes ago", etc. from backend
    return value; // Or implement custom logic if needed
  }
}