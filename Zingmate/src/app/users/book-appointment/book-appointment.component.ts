import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';


@Component({
  selector: 'app-book-appointment',
  standalone:false,
  templateUrl: './book-appointment.component.html',
  styleUrls: ['./book-appointment.component.css']
})
export class BookAppointmentComponent implements OnInit {
  appointmentForm!: FormGroup;
  doctors = [
    { id: 1, name: 'Dr. Anish Sharma (Cardiologist)' },
    { id: 2, name: 'Dr. Bina Koirala (Dermatologist)' },
    { id: 3, name: 'Dr. Suresh Adhikari (Dentist)' }
  ];

  constructor(private fb: FormBuilder) {}

  ngOnInit(): void {
    this.appointmentForm = this.fb.group({
      name: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', [Validators.required, Validators.pattern(/^[0-9]{10}$/)]],
      date: ['', Validators.required],
      time: ['', Validators.required],
      doctor: ['', Validators.required]
    });
  }

  bookAppointment(): void {
    if (this.appointmentForm.invalid) {
      this.appointmentForm.markAllAsTouched();
     
      return;
    }

    const appointmentData = this.appointmentForm.value;
    console.log('Appointment Booked:', appointmentData);


    this.appointmentForm.reset();
  }
}
