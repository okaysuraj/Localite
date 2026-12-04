import { useState } from 'react';
import { Alert, View } from 'react-native';
import { submitReview } from '../../services/api';
import { useAction } from '../../hooks/useResource';
import { Action, Field, Page, ui } from '../../components/ui/Screen';
export default function WriteReviewScreen({ navigation, route }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const action = useAction();
  const save = async () => {
    const result = await action.run(() => submitReview(route.params.eventId, { rating, comment: comment.trim() }));
    if (result.ok) Alert.alert('Review saved', 'Thanks for sharing your experience.', [{ text: 'Done', onPress: () => navigation.goBack() }]);
  };
  return <Page title="How was your gathering?" subtitle="Reviews are available to checked-in attendees.">
    <View style={ui.row}>{[1, 2, 3, 4, 5].map(value => <Action key={value} title={String(value)} secondary={rating !== value} onPress={() => setRating(value)} />)}</View>
    <Field label="Your experience" value={comment} onChangeText={setComment} maxLength={255} multiline placeholder="What made it memorable?" />
    <Action title="Post review" busy={action.busy} onPress={save} />
  </Page>;
}
