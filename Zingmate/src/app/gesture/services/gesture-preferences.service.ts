import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../environment';
import { GesturePreferenceDto, GestureLogDto } from '../models/gesture.model';
import { ApiResponse } from '../../users/user.service';

@Injectable({
  providedIn: 'root'
})
export class GesturePreferencesService {
  private apiUrl = `${environment.baseUrl}/api/gesture`;

  constructor(private http: HttpClient) {}

  getPreferences(): Observable<GesturePreferenceDto> {
    return this.http.get<ApiResponse<GesturePreferenceDto>>(`${this.apiUrl}/preferences`).pipe(
      map(res => res.data)
    );
  }

  updatePreferences(prefs: GesturePreferenceDto): Observable<GesturePreferenceDto> {
    return this.http.put<ApiResponse<GesturePreferenceDto>>(`${this.apiUrl}/preferences`, prefs).pipe(
      map(res => res.data)
    );
  }

  logGesture(log: GestureLogDto): Observable<any> {
    return this.http.post<ApiResponse<any>>(`${this.apiUrl}/log`, log);
  }

  getAnalytics(days: number = 7): Observable<any> {
    return this.http.get<ApiResponse<any>>(`${this.apiUrl}/analytics?days=${days}`).pipe(
      map(res => res.data)
    );
  }
}
