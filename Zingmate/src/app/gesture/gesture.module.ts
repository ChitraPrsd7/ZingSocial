import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClientModule } from '@angular/common/http';
import { GesturePanelComponent } from './gesture-panel/gesture-panel.component';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatSnackBarModule } from '@angular/material/snack-bar';

@NgModule({
  declarations: [
    GesturePanelComponent
  ],
  imports: [
    CommonModule,
    FormsModule,
    HttpClientModule,
    MatTooltipModule,
    MatSnackBarModule
  ],
  exports: [
    GesturePanelComponent
  ]
})
export class GestureModule { }
