import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, SafeAreaView, Alert,
  PermissionsAndroid, Platform,
} from 'react-native';
import { RTCView } from 'react-native-webrtc';
import { Ionicons } from '@expo/vector-icons';
import {
  getLocalStream, createCall, answerCall,
  listenForAnswer, listenForICECandidates, endCall,
} from '../services/callService';
import { Colors, Spacing, Radius, Typography } from '../constants/theme';

export default function CallScreen({ route, navigation }) {
  const { friendId, friendName, callId: incomingCallId, isIncoming } = route.params;
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isCamOff, setIsCamOff] = useState(false);
  const [status, setStatus] = useState(isIncoming ? 'incoming' : 'calling');
  const pcRef = useRef(null);
  const callIdRef = useRef(incomingCallId || null);
  const unsubs = useRef([]);

  useEffect(() => {
    setupStream();
    return () => cleanup();
  }, []);

  const requestCallPermissions = async () => {
    if (Platform.OS !== 'android') return true;
    const result = await PermissionsAndroid.requestMultiple([
      PermissionsAndroid.PERMISSIONS.CAMERA,
      PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
    ]);
    return (
      result['android.permission.CAMERA'] === PermissionsAndroid.RESULTS.GRANTED &&
      result['android.permission.RECORD_AUDIO'] === PermissionsAndroid.RESULTS.GRANTED
    );
  };

  const setupStream = async () => {
    try {
      const granted = await requestCallPermissions();
      if (!granted) {
        Alert.alert('Permission denied', 'Camera and microphone access is required.');
        navigation.goBack();
        return;
      }
      const stream = await getLocalStream();
      setLocalStream(stream);
      if (!isIncoming) await startCall(stream);
    } catch (e) {
      console.error('Call setup error:', e);
      Alert.alert('Call failed', e.message || 'Unable to start the call. Please try again.');
      navigation.goBack();
    }
  };

  const startCall = async (stream) => {
    try {
      console.log('startCall: creating call...');
      const { pc, callId } = await createCall(route.params.userId, friendId);
      callIdRef.current = callId;
      pcRef.current = pc;
      console.log('startCall: call created, callId:', callId);

      const tracks = Array.from(stream.getTracks());
      console.log('startCall: tracks count:', tracks.length);
      tracks.forEach(track => {
        console.log('startCall: adding track:', track.kind);
        pc.addTrack(track, stream);
      });
      console.log('startCall: tracks added');

      pc.ontrack = ({ streams }) => {
        console.log('startCall: ontrack received');
        setRemoteStream(streams[0]);
      };

      unsubs.current.push(listenForAnswer(callId, pc));
      unsubs.current.push(listenForICECandidates(callId, pc, 'callee'));
      console.log('startCall: listeners attached');
    } catch (e) {
      console.error('startCall error:', e);
      throw e;
    }
  };

  const handleAnswer = async () => {
    try {
      console.log('handleAnswer: starting...');
      setStatus('active');
      const { pc } = await answerCall(callIdRef.current);
      pcRef.current = pc;
      console.log('handleAnswer: call answered');

      const tracks = Array.from(localStream?.getTracks() || []);
      console.log('handleAnswer: adding tracks:', tracks.length);
      tracks.forEach(track => pc.addTrack(track, localStream));

      pc.ontrack = ({ streams }) => {
        console.log('handleAnswer: ontrack received');
        setRemoteStream(streams[0]);
      };

      unsubs.current.push(listenForICECandidates(callIdRef.current, pc, 'caller'));
      console.log('handleAnswer: done');
    } catch (e) {
      console.error('handleAnswer error:', e);
      throw e;
    }
  };

  const handleEnd = async () => {
    if (callIdRef.current) await endCall(callIdRef.current);
    cleanup();
    navigation.goBack();
  };

  const cleanup = () => {
    console.log('cleanup: starting...');
    try {
      unsubs.current.forEach(u => u());
      pcRef.current?.close();
      const tracks = Array.from(localStream?.getTracks() || []);
      console.log('cleanup: stopping tracks:', tracks.length);
      tracks.forEach(t => t.stop());
    } catch (e) {
      console.error('cleanup error:', e);
    }
    console.log('cleanup: done');
  };

  const toggleMute = () => {
    try {
      const audioTracks = Array.from(localStream?.getAudioTracks() || []);
      console.log('toggleMute: audio tracks:', audioTracks.length);
      audioTracks.forEach(t => { t.enabled = !t.enabled; });
    } catch (e) {
      console.error('toggleMute error:', e);
    }
    setIsMuted(p => !p);
  };

  const toggleCam = () => {
    try {
      const videoTracks = Array.from(localStream?.getVideoTracks() || []);
      console.log('toggleCam: video tracks:', videoTracks.length);
      videoTracks.forEach(t => { t.enabled = !t.enabled; });
    } catch (e) {
      console.error('toggleCam error:', e);
    }
    setIsCamOff(p => !p);
  };

  return (
    <SafeAreaView style={styles.container}>
      {remoteStream ? (
        <RTCView streamURL={remoteStream.toURL()} style={styles.remoteVideo} objectFit="cover" />
      ) : (
        <View style={styles.waitingView}>
          <Text style={styles.friendName}>{friendName}</Text>
          <Text style={styles.statusText}>
            {status === 'calling' ? 'Calling...' : status === 'incoming' ? 'Incoming call' : 'Connecting...'}
          </Text>
        </View>
      )}

      {localStream && (
        <RTCView streamURL={localStream.toURL()} style={styles.localVideo} objectFit="cover" zOrder={1} />
      )}

      <View style={styles.controls}>
        <TouchableOpacity style={[styles.btn, isMuted && styles.btnActive]} onPress={toggleMute}>
          <Ionicons name={isMuted ? 'mic-off' : 'mic'} size={24} color={Colors.white} />
        </TouchableOpacity>

        <TouchableOpacity style={styles.endBtn} onPress={handleEnd}>
          <Ionicons name="call" size={28} color={Colors.white} style={{ transform: [{ rotate: '135deg' }] }} />
        </TouchableOpacity>

        {status === 'incoming' && !remoteStream && (
          <TouchableOpacity style={styles.answerBtn} onPress={handleAnswer}>
            <Ionicons name="call" size={28} color={Colors.white} />
          </TouchableOpacity>
        )}

        <TouchableOpacity style={[styles.btn, isCamOff && styles.btnActive]} onPress={toggleCam}>
          <Ionicons name={isCamOff ? 'videocam-off' : 'videocam'} size={24} color={Colors.white} />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  remoteVideo: { flex: 1 },
  waitingView: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  friendName: { fontSize: Typography.xxl, fontWeight: '700', color: Colors.white, marginBottom: Spacing.sm },
  statusText: { fontSize: Typography.base, color: 'rgba(255,255,255,0.6)' },
  localVideo: {
    position: 'absolute', top: 60, right: 20,
    width: 100, height: 150, borderRadius: Radius.lg,
    borderWidth: 2, borderColor: Colors.white,
  },
  controls: {
    position: 'absolute', bottom: 48, left: 0, right: 0,
    flexDirection: 'row', justifyContent: 'center',
    alignItems: 'center', gap: Spacing.xl,
  },
  btn: {
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center', alignItems: 'center',
  },
  btnActive: { backgroundColor: 'rgba(255,255,255,0.5)' },
  endBtn: {
    width: 68, height: 68, borderRadius: 34,
    backgroundColor: Colors.danger,
    justifyContent: 'center', alignItems: 'center',
  },
  answerBtn: {
    width: 68, height: 68, borderRadius: 34,
    backgroundColor: Colors.online,
    justifyContent: 'center', alignItems: 'center',
  },
});
