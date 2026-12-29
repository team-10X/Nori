import { graphql } from '@/gql';

export const FestivalCalendarDocument = graphql(`
  query FestivalCalendar($month: String!, $language: Language!) {
    festivalCalendar(month: $month, language: $language) {
      ongoingCount
      days {
        date
        count
      }
    }
  }
`);
