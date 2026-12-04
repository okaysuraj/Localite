import { Component } from 'react';
import { Text, View } from 'react-native';
import { Action, ui } from './ui/Screen';
export default class NativeFeatureBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (this.state.failed) return <View style={{ padding: 16 }}><Text style={ui.muted}>Audio is unavailable in this build. Install the latest development APK and try again.</Text>
      {this.props.onClose ? <Action secondary title="Close audio" onPress={this.props.onClose} /> : null}</View>;
    return this.props.children;
  }
}
