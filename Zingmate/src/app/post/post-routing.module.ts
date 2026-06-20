import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { FeedComponent } from './components/feed/feed.component';
import { HashtagSearchComponent } from './hashtag-search/hashtag-search.component';

const routes: Routes = [
  { path: '', component: FeedComponent },
  { path: 'hashtag/:hashtag', component: HashtagSearchComponent },

  
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class PostRoutingModule {}