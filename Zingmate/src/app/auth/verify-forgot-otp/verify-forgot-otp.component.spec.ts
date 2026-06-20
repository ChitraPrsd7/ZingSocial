import { ComponentFixture, TestBed } from '@angular/core/testing';

import { VerifyForgotOtpComponent } from './verify-forgot-otp.component';

describe('VerifyForgotOtpComponent', () => {
  let component: VerifyForgotOtpComponent;
  let fixture: ComponentFixture<VerifyForgotOtpComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [VerifyForgotOtpComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(VerifyForgotOtpComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
