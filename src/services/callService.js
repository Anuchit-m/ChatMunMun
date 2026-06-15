import {
  RTCPeerConnection,
  mediaDevices,
} from 'react-native-webrtc';
import { db } from '../../config/firebaseConfig';
import {
  doc, collection, addDoc, setDoc,
  onSnapshot, getDoc, updateDoc,
} from 'firebase/firestore';


const METERED_API_KEY = 'YOUR_METERED_API_KEY_HERE';

const getTurnServers = async () => {
  const res = await fetch(
    `https://chatmunmun.metered.live/api/v1/turn/credentials?apiKey=${METERED_API_KEY}`
  );
  const data = await res.json();
  return data.iceServers || [];
};

export const getLocalStream = async () => {
  console.log('getLocalStream: requesting user media...');
  const stream = await mediaDevices.getUserMedia({
    audio: true,
    video: { facingMode: 'user', width: 640, height: 480 },
  });
  console.log('getLocalStream: stream obtained');
  return stream;
};

export const createCall = async (callerId, calleeId) => {
  console.log('createCall: getting TURN servers...');
  const iceServers = await getTurnServers();
  console.log('createCall: creating peer connection...');
  const pc = new RTCPeerConnection({ iceServers });

  const callRef = doc(collection(db, 'calls'));
  const callerCandidates = collection(callRef, 'callerCandidates');

  pc.onicecandidate = ({ candidate }) => {
    console.log('createCall: onicecandidate:', candidate ? 'has candidate' : 'null');
    if (candidate) {
      addDoc(callerCandidates, {
        candidate: candidate.candidate,
        sdpMid: candidate.sdpMid,
        sdpMLineIndex: candidate.sdpMLineIndex,
      });
    }
  };

  console.log('createCall: creating offer...');
  const offer = await pc.createOffer();
  console.log('createCall: setting local description...');
  await pc.setLocalDescription(offer);

  console.log('createCall: saving to Firestore...');
  await setDoc(callRef, {
    offer: { type: offer.type, sdp: offer.sdp },
    callerId,
    calleeId,
    status: 'ringing',
    createdAt: new Date(),
  });

  console.log('createCall: done, callId:', callRef.id);
  return { pc, callId: callRef.id };
};

export const answerCall = async (callId) => {
  const iceServers = await getTurnServers();
  const pc = new RTCPeerConnection({ iceServers });

  const callRef = doc(db, 'calls', callId);
  const calleeCandidates = collection(callRef, 'calleeCandidates');

  pc.onicecandidate = ({ candidate }) => {
    if (candidate) {
      addDoc(calleeCandidates, {
        candidate: candidate.candidate,
        sdpMid: candidate.sdpMid,
        sdpMLineIndex: candidate.sdpMLineIndex,
      });
    }
  };

  const callSnap = await getDoc(callRef);
  const { offer } = callSnap.data();
  await pc.setRemoteDescription(offer);

  const answer = await pc.createAnswer();
  await pc.setLocalDescription(answer);

  await updateDoc(callRef, {
    answer: { type: answer.type, sdp: answer.sdp },
    status: 'active',
  });

  return { pc, callId };
};

export const listenForAnswer = (callId, pc) => {
  const callRef = doc(db, 'calls', callId);
  return onSnapshot(callRef, (snap) => {
    const data = snap.data();
    if (data?.answer && !pc.currentRemoteDescription) {
      pc.setRemoteDescription(data.answer);
    }
  });
};

export const listenForICECandidates = (callId, pc, side) => {
  const callRef = doc(db, 'calls', callId);
  const candidates = collection(callRef, `${side}Candidates`);
  return onSnapshot(candidates, (snap) => {
    snap.docChanges().forEach(({ type, doc: changeDoc }) => {
      if (type === 'added') {
        const data = changeDoc.data();
        if (data.candidate) {
          pc.addIceCandidate({
            candidate: data.candidate,
            sdpMid: data.sdpMid,
            sdpMLineIndex: data.sdpMLineIndex,
          });
        }
      }
    });
  });
};

export const endCall = async (callId) => {
  await updateDoc(doc(db, 'calls', callId), { status: 'ended' });
};
