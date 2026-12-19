import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera } from '@phosphor-icons/react';
import { useAuth } from '../../context/AuthContext';
import { getCurrentUser, updateProfile } from '../../services/api';
import { uploadMedia } from '../../services/media';
import { useAction, useResource } from '../../hooks/useResource';
import {
  Avatar,
  Button,
  Card,
  ErrorBanner,
  Field,
  LoadingState,
  Page,
  TextArea,
} from '../../components/UI';

const FIELDS = [
  ['username', 'Display name', 'text', 80],
  ['neighborhood', 'Neighborhood', 'text', 255],
  ['sportsInterests', 'Sports interests', 'text', 255],
  ['interests', 'Other interests', 'text', 255],
  ['lookingFor', 'Looking for', 'text', 255],
  ['availability', 'Availability', 'text', 255],
  ['gender', 'Gender', 'text', 255],
  ['age', 'Age', 'number', undefined],
  ['instagramHandle', 'Instagram handle', 'text', 255],
  ['twitterHandle', 'X / Twitter handle', 'text', 255],
  ['linkedinHandle', 'LinkedIn handle', 'text', 255],
];

export default function EditProfilePage() {
  const { cacheProfile } = useAuth();
  const navigate = useNavigate();
  const action = useAction();
  const profile = useResource(getCurrentUser);
  const [draft, setDraft] = useState(null);
  const [notice, setNotice] = useState('');

  const form =
    draft ||
    (profile.data
      ? {
          username: profile.data.username || '',
          bio: profile.data.bio || '',
          neighborhood: profile.data.neighborhood || '',
          sportsInterests: profile.data.sportsInterests || '',
          interests: profile.data.interests || '',
          lookingFor: profile.data.lookingFor || '',
          availability: profile.data.availability || '',
          gender: profile.data.gender || '',
          age: profile.data.age ?? '',
          instagramHandle: profile.data.instagramHandle || '',
          twitterHandle: profile.data.twitterHandle || '',
          linkedinHandle: profile.data.linkedinHandle || '',
          profilePhotoUrl: profile.data.profilePhotoUrl || '',
        }
      : null);

  const set = (key, value) => setDraft((prev) => ({ ...(prev || form), [key]: value }));

  const handleAvatar = async (file) => {
    if (!file) return;
    setNotice('');
    const uploaded = await action.run(() => uploadMedia(file, { purpose: 'profile' }));
    if (uploaded.ok && uploaded.value?.url) {
      set('profilePhotoUrl', uploaded.value.url);
      setNotice('Photo uploaded. Save profile to apply it.');
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setNotice('');
    const payload = {
      ...form,
      age: form.age === '' || form.age == null ? null : Number(form.age),
    };
    const res = await action.run(() => updateProfile(payload));
    if (res.ok && res.value) {
      try {
        cacheProfile(res.value);
      } catch {
        // Ignore stale cache error
      }
      navigate('/settings', { replace: true });
    }
  };

  if (profile.loading || !form) return <LoadingState label="Loading profile..." />;

  return (
    <Page maxWidth="max-w-2xl" eyebrow="PROFILE" title="Edit profile">
      {(profile.error || action.error) && <ErrorBanner message={profile.error || action.error} />}
      {notice && (
        <div className="rounded-2xl border border-accent/25 bg-accent-subtle px-4 py-3 text-sm text-accent">
          {notice}
        </div>
      )}
      <Card>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="flex items-center gap-4 pb-2">
            <Avatar user={{ ...profile.data, profilePhotoUrl: form.profilePhotoUrl, username: form.username }} size="lg" />
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-btn border border-border bg-surface px-4 py-2 text-sm font-semibold text-fg hover:bg-bg-subtle">
              <Camera size={17} />
              <span>Change photo</span>
              <input
                type="file"
                accept="image/*"
                disabled={action.busy}
                className="hidden"
                onChange={(e) => {
                  void handleAvatar(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
            </label>
          </div>
          <TextArea
            label="Bio"
            rows={3}
            maxLength={500}
            value={form.bio}
            onChange={(e) => set('bio', e.target.value)}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            {FIELDS.map(([key, label, type, maxLength]) => (
              <Field
                key={key}
                label={label}
                type={type}
                maxLength={maxLength}
                min={type === 'number' ? 13 : undefined}
                max={type === 'number' ? 120 : undefined}
                value={form[key]}
                onChange={(e) => set(key, e.target.value)}
              />
            ))}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" type="button" onClick={() => navigate('/settings')}>
              Cancel
            </Button>
            <Button type="submit" busy={action.busy}>
              Save profile
            </Button>
          </div>
        </form>
      </Card>
    </Page>
  );
}
