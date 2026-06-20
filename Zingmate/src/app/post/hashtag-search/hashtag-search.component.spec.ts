import { ComponentFixture, TestBed } from '@angular/core/testing';

import { HashtagSearchComponent } from './hashtag-search.component';

describe('HashtagSearchComponent', () => {
  let component: HashtagSearchComponent;
  let fixture: ComponentFixture<HashtagSearchComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [HashtagSearchComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(HashtagSearchComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
