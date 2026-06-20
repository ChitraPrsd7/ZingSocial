import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';

@Component({
  selector: 'app-list-appointment',
  standalone: false,
  templateUrl: './list-appointment.component.html',
  styleUrls: ['./list-appointment.component.css']
})
export class ListAppointmentComponent implements OnInit {

  appointments: any[] = [];

  constructor(public router: Router) {}

  ngOnInit(): void {
    this.loadDummyData();
  }

  loadDummyData() {
    this.appointments = [
      {
        id: 1,
        hospid: 'HSP101',
        ipdno: 'IPD2025-01',
        date: '2025-11-06',
        patientName: 'Aarav Sharma',
        age: 29,
        gender: 'Male',
        address: 'Kathmandu',
        phone: '9812345678',
        doctor: 'Dr. Bina Koirala (Dermatologist)',
        status: 'Confirmed'
      },
      {
        id: 2,
        hospid: 'HSP102',
        ipdno: 'IPD2025-02',
        date: '2025-11-07',
        patientName: 'Sita Thapa',
        age: 35,
        gender: 'Female',
        address: 'Lalitpur',
        phone: '9801234567',
        doctor: 'Dr. Anish Sharma (Cardiologist)',
        status: 'Pending'
      },
      {
        id: 3,
        hospid: 'HSP103',
        ipdno: 'IPD2025-03',
        date: '2025-11-08',
        patientName: 'Ramesh Adhikari',
        age: 42,
        gender: 'Male',
        address: 'Bhaktapur',
        phone: '9845123456',
        doctor: 'Dr. Suresh Adhikari (Dentist)',
        status: 'Cancelled'
      }
    ];
  }

  deleteAppointment(id: number) {
    if (confirm('Are you sure you want to delete this appointment?')) {
      this.appointments = this.appointments.filter(a => a.id !== id);
      alert('Appointment deleted successfully.');
    }
  }

  editAppointment(id: number) {
    alert(`Edit appointment with ID: ${id}`);
  }

  viewAppointment(id: number) {
    // alert(`View appointment with ID: ${id}`);
  }

  addAppointment() {
    this.router.navigate(['/user/appointment-book']);
  }
}
